import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@4.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ReservationPayload {
  reservation_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  cleaning_fee: number;
  service_fee: number;
  special_requests?: string;
  client_email: string;
  client_name: string;
  type?: "new" | "confirmed" | "cancelled" | "completed";
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY not configured");

    const resend = new Resend(RESEND_API_KEY);
    const payload: ReservationPayload = await req.json();
    const notificationType = payload.type || "new";
    const appBaseUrl = Deno.env.get("APP_BASE_URL") || "http://localhost:5173";
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Resolve client email server-side if not provided
    if (!payload.client_email && payload.reservation_id) {
      const { data: reservation } = await supabaseAdmin
        .from("reservations")
        .select("user_id")
        .eq("id", payload.reservation_id)
        .single();
      if (reservation?.user_id) {
        const { data: userData } = await supabaseAdmin.auth.admin.getUserById(reservation.user_id);
        if (userData?.user?.email) {
          payload.client_email = userData.user.email;
        }
        if (!payload.client_name || payload.client_name === "Hóspede") {
          const { data: profile } = await supabaseAdmin
            .from("profiles")
            .select("full_name")
            .eq("user_id", reservation.user_id)
            .maybeSingle();
          if (profile?.full_name) payload.client_name = profile.full_name;
        }
      }
    }

    // Get admin users with email notifications enabled
    const { data: adminRoles } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin");

    const adminUserIds = adminRoles?.map((r: any) => r.user_id) || [];

    // Get notification settings for admins who want email
    const adminEmails: string[] = [];
    for (const uid of adminUserIds) {
      const { data: settings } = await supabaseAdmin
        .from("notification_settings")
        .select("receive_email_notifications")
        .eq("user_id", uid)
        .maybeSingle();

      // Default to true if no settings exist
      if (!settings || settings.receive_email_notifications) {
        // Get admin email from auth
        const { data: userData } = await supabaseAdmin.auth.admin.getUserById(uid);
        if (userData?.user?.email) {
          adminEmails.push(userData.user.email);
        }
      }
    }

    const formatDate = (d: string) =>
      new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });

    const reservationHtml = `
      <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #0077b6; padding: 24px; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 22px;">🏖️ Copacabana Stay</h1>
        </div>
        <div style="background: #f8f9fa; padding: 24px; border-radius: 0 0 12px 12px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px 0; color: #666;">Check-in</td><td style="padding: 8px 0; font-weight: bold;">${formatDate(payload.check_in)}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Check-out</td><td style="padding: 8px 0; font-weight: bold;">${formatDate(payload.check_out)}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Hóspedes</td><td style="padding: 8px 0; font-weight: bold;">${payload.guests}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Total</td><td style="padding: 8px 0; font-weight: bold; color: #0077b6;">R$ ${payload.total_price.toFixed(2)}</td></tr>
            ${payload.special_requests ? `<tr><td style="padding: 8px 0; color: #666;">Pedidos</td><td style="padding: 8px 0;">${payload.special_requests}</td></tr>` : ""}
          </table>
        </div>
      </div>
    `;

    const results = { admin: false, client: false };

    if (notificationType === "completed") {
      // Send review invitation email to client
      if (payload.client_email) {
        const reviewUrl = `${appBaseUrl}/minha-conta`;
        const { error } = await resend.emails.send({
          from: "Copacabana Stay <onboarding@resend.dev>",
          to: [payload.client_email],
          subject: "Como foi sua estadia? Avalie sua experiência! ⭐ - Copacabana Stay",
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 20px;">
              <p>Olá <strong>${payload.client_name}</strong>,</p>
              <p>Esperamos que você tenha tido uma estadia maravilhosa em Copacabana! 🏖️</p>
              <p>Gostaríamos muito de saber como foi sua experiência. Sua avaliação nos ajuda a melhorar e ajuda outros hóspedes a conhecerem nosso espaço.</p>
              ${reservationHtml}
              <div style="margin-top: 24px; text-align: center;">
                <p style="font-size: 32px; margin: 0;">⭐⭐⭐⭐⭐</p>
                <p style="color: #666; font-size: 14px; margin: 8px 0 16px;">Clique abaixo para avaliar sua estadia</p>
                <a href="${reviewUrl}" style="background: #0077b6; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">Avaliar Minha Estadia</a>
              </div>
              <div style="margin-top: 24px; padding: 16px; background: #f0f9ff; border-radius: 8px; text-align: center;">
                <p style="margin: 0; color: #0077b6; font-size: 13px;">💙 Sua avaliação também pode ser publicada no Google para ajudar outros viajantes!</p>
              </div>
              <p style="margin-top: 20px; color: #666; font-size: 13px;">Obrigado por escolher a Copacabana Stay. Esperamos vê-lo novamente! 🌊</p>
            </div>
          `,
        });
        if (!error) results.client = true;
        else console.error("Review email error:", error);
      }
    } else if (notificationType === "confirmed") {
      // Send confirmation email to client only
      if (payload.client_email) {
        const { error } = await resend.emails.send({
          from: "Copacabana Stay <onboarding@resend.dev>",
          to: [payload.client_email],
          subject: "Reserva Confirmada! 🎉 - Copacabana Stay",
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 20px;">
              <p>Olá <strong>${payload.client_name}</strong>,</p>
              <p>Ótima notícia! Sua reserva foi <strong style="color: #0077b6;">confirmada</strong> pelo anfitrião. 🎉</p>
              ${reservationHtml}
              <div style="margin-top: 20px; padding: 16px; background: #e8f5e9; border-radius: 8px;">
                <p style="margin: 0; color: #2e7d32; font-weight: bold;">✅ Reserva Confirmada</p>
                <p style="margin: 8px 0 0; color: #333; font-size: 13px;">O pagamento será combinado diretamente com o anfitrião. Em caso de dúvidas, entre em contato pelo WhatsApp.</p>
              </div>
              <p style="margin-top: 20px; color: #666; font-size: 13px;">Estamos ansiosos para recebê-lo! Até breve! 🏖️</p>
            </div>
          `,
        });
        if (!error) results.client = true;
        else console.error("Confirmation email error:", error);
      }
    } else if (notificationType === "cancelled") {
      // Send cancellation email to client only
      if (payload.client_email) {
        const { error } = await resend.emails.send({
          from: "Copacabana Stay <onboarding@resend.dev>",
          to: [payload.client_email],
          subject: "Reserva Cancelada - Copacabana Stay",
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 20px;">
              <p>Olá <strong>${payload.client_name}</strong>,</p>
              <p>Infelizmente sua reserva foi <strong style="color: #d32f2f;">cancelada</strong>.</p>
              ${reservationHtml}
              <p style="margin-top: 20px; color: #666; font-size: 13px;">Se tiver dúvidas, entre em contato conosco pelo WhatsApp.</p>
            </div>
          `,
        });
        if (!error) results.client = true;
        else console.error("Cancellation email error:", error);
      }
    } else {
      // Original "new" reservation flow
      // Send to client
      if (payload.client_email) {
        const { error } = await resend.emails.send({
          from: "Copacabana Stay <onboarding@resend.dev>",
          to: [payload.client_email],
          subject: "Confirmação de Reserva - Copacabana Stay",
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 20px;">
              <p>Olá <strong>${payload.client_name}</strong>,</p>
              <p>Sua reserva foi recebida com sucesso! Aguarde a confirmação do anfitrião.</p>
              ${reservationHtml}
              <div style="margin-top: 20px; padding: 16px; background: #fff3cd; border-radius: 8px; border-left: 4px solid #ffc107;">
                <p style="margin: 0; color: #856404; font-weight: bold;">⏰ Prazo de Pagamento: 24 horas</p>
                <p style="margin: 8px 0 0; color: #856404; font-size: 13px;">Para garantir sua reserva, realize o pagamento em até <strong>24 horas</strong>. Após esse prazo, a reserva será automaticamente cancelada e as datas ficarão disponíveis para outros hóspedes.</p>
                <p style="margin: 8px 0 0; color: #856404; font-size: 13px;">Acesse sua conta para efetuar o pagamento: <a href="${appBaseUrl}/minha-conta" style="color: #0077b6; font-weight: bold;">Minha Conta</a></p>
              </div>
              <p style="margin-top: 20px; color: #666; font-size: 13px;">Em caso de dúvidas, entre em contato pelo WhatsApp.</p>
            </div>
          `,
        });
        if (!error) results.client = true;
        else console.error("Client email error:", error);
      }

      // Send to admins
      if (adminEmails.length > 0) {
        const { error } = await resend.emails.send({
          from: "Copacabana Stay <onboarding@resend.dev>",
          to: adminEmails,
          subject: `Nova Reserva - ${payload.client_name}`,
          html: `
            <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 20px;">
              <p>📩 <strong>Nova reserva recebida!</strong></p>
              <p>Hóspede: <strong>${payload.client_name}</strong> (${payload.client_email})</p>
              ${reservationHtml}
              <p style="margin-top: 20px;"><a href="${appBaseUrl}/admin" style="background: #0077b6; color: white; padding: 10px 24px; border-radius: 8px; text-decoration: none;">Ver no Painel Admin</a></p>
            </div>
          `,
        });
        if (!error) results.admin = true;
        else console.error("Admin email error:", error);
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Notification error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

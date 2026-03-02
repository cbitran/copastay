import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { Resend } from "npm:resend@4.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const appBaseUrl = Deno.env.get("APP_BASE_URL") || "http://localhost:5173";
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Find pending reservations older than 24 hours
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { data: expiredReservations, error: fetchError } = await supabaseAdmin
      .from("reservations")
      .select("id, user_id, check_in, check_out, guests, total_price, created_at")
      .eq("status", "pending")
      .lt("created_at", cutoff);

    if (fetchError) throw fetchError;
    if (!expiredReservations || expiredReservations.length === 0) {
      return new Response(JSON.stringify({ cancelled: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check which ones have NO paid payment
    const cancelledIds: string[] = [];

    for (const res of expiredReservations) {
      const { data: paidPayments } = await supabaseAdmin
        .from("payments")
        .select("id")
        .eq("reservation_id", res.id)
        .eq("status", "paid")
        .limit(1);

      if (!paidPayments || paidPayments.length === 0) {
        // Cancel reservation
        await supabaseAdmin
          .from("reservations")
          .update({ status: "cancelled" })
          .eq("id", res.id);

        cancelledIds.push(res.id);

        // Send cancellation email to client
        try {
          const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
          if (RESEND_API_KEY) {
            const resend = new Resend(RESEND_API_KEY);
            const { data: userData } = await supabaseAdmin.auth.admin.getUserById(res.user_id);
            const { data: profile } = await supabaseAdmin
              .from("profiles")
              .select("full_name")
              .eq("user_id", res.user_id)
              .maybeSingle();

            if (userData?.user?.email) {
              const formatDate = (d: string) =>
                new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {
                  day: "2-digit", month: "long", year: "numeric",
                });

              await resend.emails.send({
                from: "Copacabana Stay <onboarding@resend.dev>",
                to: [userData.user.email],
                subject: "Reserva Cancelada por Falta de Pagamento - Copacabana Stay",
                html: `
                  <div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 20px;">
                    <div style="background: #0077b6; padding: 24px; border-radius: 12px 12px 0 0;">
                      <h1 style="color: white; margin: 0; font-size: 22px;">🏖️ Copacabana Stay</h1>
                    </div>
                    <div style="padding: 24px;">
                      <p>Olá <strong>${profile?.full_name || "Hóspede"}</strong>,</p>
                      <p>Infelizmente, sua reserva foi <strong style="color: #d32f2f;">cancelada automaticamente</strong> pois o pagamento não foi realizado dentro do prazo de 24 horas.</p>
                      <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0;">
                        <p style="margin: 4px 0;"><strong>Check-in:</strong> ${formatDate(res.check_in)}</p>
                        <p style="margin: 4px 0;"><strong>Check-out:</strong> ${formatDate(res.check_out)}</p>
                        <p style="margin: 4px 0;"><strong>Total:</strong> R$ ${Number(res.total_price).toFixed(2)}</p>
                      </div>
                      <p>As datas foram liberadas e estão disponíveis para novas reservas. Se desejar, faça uma nova reserva e realize o pagamento dentro do prazo.</p>
                      <p style="margin-top: 20px;"><a href="${appBaseUrl}" style="background: #0077b6; color: white; padding: 10px 24px; border-radius: 8px; text-decoration: none;">Fazer Nova Reserva</a></p>
                    </div>
                  </div>
                `,
              });
            }
          }
        } catch (emailErr) {
          console.error("Email error for reservation", res.id, emailErr);
        }
      }
    }

    console.log(`Cancelled ${cancelledIds.length} unpaid reservations:`, cancelledIds);

    return new Response(JSON.stringify({ cancelled: cancelledIds.length, ids: cancelledIds }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Cancel unpaid error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});

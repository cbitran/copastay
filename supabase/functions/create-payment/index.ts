import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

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
    const mercadopagoToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
    if (!mercadopagoToken) throw new Error("MERCADOPAGO_ACCESS_TOKEN is not configured");

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (!user?.email) throw new Error("Usuário não autenticado");

    const { reservation_id } = await req.json();
    if (!reservation_id) throw new Error("reservation_id é obrigatório");

    // Fetch reservation with admin client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: reservation, error: resError } = await supabaseAdmin
      .from("reservations")
      .select("*")
      .eq("id", reservation_id)
      .single();

    if (resError || !reservation) throw new Error("Reserva não encontrada");
    if (reservation.user_id !== user.id) throw new Error("Não autorizado");

    const amount = Number(reservation.total_price);
    const description = `Reserva Copacabana Stay - ${reservation.check_in} a ${reservation.check_out}`;

    const appBaseUrl =
      Deno.env.get("APP_BASE_URL") ||
      req.headers.get("origin") ||
      "http://localhost:5173";

    // Checkout Pro URL for card payments in MercadoPago.
    const preferenceResponse = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${mercadopagoToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        items: [
          {
            title: "Reserva Copacabana Stay",
            description,
            quantity: 1,
            currency_id: "BRL",
            unit_price: amount,
          },
        ],
        payer: {
          email: user.email,
        },
        metadata: {
          reservation_id,
          user_id: user.id,
        },
        external_reference: reservation_id,
        back_urls: {
          success: `${appBaseUrl}/payment-success?reservation_id=${reservation_id}`,
          failure: `${appBaseUrl}/?payment_cancelled=true`,
          pending: `${appBaseUrl}/?payment_pending=true`,
        },
        auto_return: "approved",
      }),
    });

    const preferenceData = await preferenceResponse.json();
    if (!preferenceResponse.ok) {
      const detail =
        preferenceData?.message ||
        preferenceData?.cause?.[0]?.description ||
        "Falha ao criar checkout no Mercado Pago";
      throw new Error(detail);
    }

    // Save payment record as pending
    await supabaseAdmin.from("payments").insert({
      reservation_id,
      user_id: user.id,
      amount,
      method: "credit_card",
      status: "pending",
      transaction_id: String(preferenceData.id ?? ""),
    });

    const paymentUrl = preferenceData.init_point || preferenceData.sandbox_init_point;
    if (!paymentUrl) throw new Error("URL de checkout não retornada pelo Mercado Pago");

    return new Response(JSON.stringify({ url: paymentUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    console.error("Payment error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});

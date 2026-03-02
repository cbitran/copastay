import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface PaymentRequest {
  reservation_id: string;
  token?: string; // Card token from MercadoPago.js
  payment_method: "credit_card" | "pix";
  installments?: number;
  payment_method_id?: string;
  payer_email: string;
  description?: string;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;
    const payload: PaymentRequest = await req.json();
    const ACCESS_TOKEN = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
    const isTestMode = ACCESS_TOKEN?.startsWith("TEST-");
    if (!ACCESS_TOKEN) throw new Error("MERCADOPAGO_ACCESS_TOKEN not configured");

    // In test mode, Mercado Pago requires the test buyer email from the same ecosystem
    const testPayerEmail = Deno.env.get("MERCADOPAGO_TEST_PAYER_EMAIL");
    const payerEmail = isTestMode && testPayerEmail ? testPayerEmail : payload.payer_email;

    // Fetch reservation to validate ownership and get amount
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: reservation, error: resError } = await supabaseAdmin
      .from("reservations")
      .select("*")
      .eq("id", payload.reservation_id)
      .single();

    if (resError || !reservation) {
      return new Response(JSON.stringify({ error: "Reserva não encontrada" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (reservation.user_id !== userId) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const amount = Number(reservation.total_price);
    const description = payload.description || `Reserva Copacabana Stay - ${reservation.check_in} a ${reservation.check_out}`;

    // Fetch payer profile for required fields
    const { data: payerProfile } = await supabaseAdmin
      .from("profiles")
      .select("full_name, cpf")
      .eq("user_id", userId)
      .maybeSingle();

    const fullName = payerProfile?.full_name || "Cliente";
    const nameParts = fullName.trim().split(" ");
    const firstName = nameParts[0] || "Cliente";
    const lastName = nameParts.slice(1).join(" ") || "User";
    const cpf = payerProfile?.cpf?.replace(/\D/g, "") || "";

    let mpPayload: any;

    if (payload.payment_method === "pix") {
      mpPayload = {
        transaction_amount: amount,
        description,
        payment_method_id: "pix",
        payer: {
          email: payerEmail,
          first_name: firstName,
          last_name: lastName,
          identification: cpf ? { type: "CPF", number: cpf } : undefined,
        },
      };
    } else {
      // Credit card with token
      if (!payload.token) {
        return new Response(JSON.stringify({ error: "Token do cartão é obrigatório" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      mpPayload = {
        transaction_amount: amount,
        token: payload.token,
        description,
        installments: payload.installments || 1,
        ...(payload.payment_method_id ? { payment_method_id: payload.payment_method_id } : {}),
        payer: {
          email: payerEmail,
        },
      };
    }

    console.log("MercadoPago payload:", JSON.stringify(mpPayload));

    // Call Mercado Pago API
    const mpResponse = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "X-Idempotency-Key": `${payload.reservation_id}-${Date.now()}`,
      },
      body: JSON.stringify(mpPayload),
    });

    const mpData = await mpResponse.json();

    if (!mpResponse.ok) {
      console.error("MercadoPago error:", mpData);
      // isTestMode already declared above
      const mpCauseCode = mpData?.cause?.[0]?.code;
      const isPixInternalError = payload.payment_method === "pix" && mpData.message === "internal_error";
      const isBinNotFound = payload.payment_method === "credit_card" && (mpData.message === "bin_not_found" || mpCauseCode === 10105);
      const isCardInternalErrorInTest = payload.payment_method === "credit_card" && mpData.message === "internal_error" && isTestMode;
      const errorDetail = isPixInternalError && isTestMode
        ? "Pix não disponível no modo teste. Use cartão de teste ou credenciais de produção."
        : isBinNotFound
          ? "Cartão de teste inválido ou não suportado. Use um número de cartão de teste válido do Mercado Pago e CPF de teste."
          : isCardInternalErrorInTest
            ? "Falha no cartão em modo teste. Verifique se o Public Key (frontend) e o Access Token (backend) pertencem à mesma conta de teste do Mercado Pago."
            : mpData.message || mpData.cause?.[0]?.description || "Tente novamente";
      return new Response(
        JSON.stringify({
          error: "Erro no processamento do pagamento",
          details: errorDetail,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Determine payment status mapping
    let paymentStatus: "pending" | "paid" | "failed" = "pending";
    if (mpData.status === "approved") paymentStatus = "paid";
    else if (mpData.status === "rejected") paymentStatus = "failed";

    // Save payment record
    const paymentRecord: any = {
      reservation_id: payload.reservation_id,
      user_id: userId,
      amount,
      method: payload.payment_method === "pix" ? "pix" : "credit_card",
      status: paymentStatus,
      transaction_id: String(mpData.id),
      paid_at: paymentStatus === "paid" ? new Date().toISOString() : null,
    };

    await supabaseAdmin.from("payments").insert(paymentRecord);

    // Build response based on payment method
    const response: any = {
      success: true,
      payment_status: mpData.status,
      payment_id: mpData.id,
    };

    // For Pix, include QR code data
    if (payload.payment_method === "pix" && mpData.point_of_interaction?.transaction_data) {
      response.pix = {
        qr_code: mpData.point_of_interaction.transaction_data.qr_code,
        qr_code_base64: mpData.point_of_interaction.transaction_data.qr_code_base64,
        ticket_url: mpData.point_of_interaction.transaction_data.ticket_url,
      };
    }

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Payment processing error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

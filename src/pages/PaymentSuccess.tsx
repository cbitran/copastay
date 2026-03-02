import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const reservationId = searchParams.get("reservation_id");
  const [updating, setUpdating] = useState(true);

  useEffect(() => {
    if (!reservationId) { setUpdating(false); return; }
    const updateStatus = async () => {
      try {
        // Mark payment as paid
        await supabase.from("payments").update({ status: "paid", paid_at: new Date().toISOString() }).eq("reservation_id", reservationId).eq("status", "pending");
        // Mark reservation as confirmed
        await supabase.from("reservations").update({ status: "confirmed" }).eq("id", reservationId).eq("status", "pending");
        // Send confirmation email (non-blocking)
        const { data: reservation } = await supabase.from("reservations").select("*").eq("id", reservationId).single();
        if (reservation) {
          const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", reservation.user_id).maybeSingle();
          supabase.functions.invoke("send-reservation-notification", {
            body: {
              reservation_id: reservationId,
              check_in: reservation.check_in,
              check_out: reservation.check_out,
              guests: reservation.guests,
              total_price: reservation.total_price,
              cleaning_fee: reservation.cleaning_fee,
              service_fee: reservation.service_fee,
              client_name: profile?.full_name || "Hóspede",
              client_email: "",
              type: "confirmed",
            },
          }).catch(console.error);
        }
      } catch (err) {
        console.error("Error updating payment status:", err);
      } finally {
        setUpdating(false);
      }
    };
    updateStatus();
  }, [reservationId]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="text-center space-y-6 max-w-md">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
          {updating ? (
            <Loader2 size={36} className="text-primary animate-spin" />
          ) : (
            <CheckCircle size={40} className="text-primary" />
          )}
        </div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          {updating ? "Confirmando pagamento..." : "Pagamento Confirmado!"}
        </h1>
        <p className="text-muted-foreground">
          {updating
            ? "Estamos finalizando sua confirmação. Isso pode levar alguns segundos."
            : "Sua reserva foi confirmada com sucesso. Você receberá um e-mail com os detalhes."}
        </p>
        {!reservationId && !updating && (
          <p className="text-sm text-amber-600">
            Não identificamos o ID da reserva na URL, mas você pode conferir em Minha Conta.
          </p>
        )}
        {reservationId && (
          <p className="text-xs text-muted-foreground">
            ID da reserva: {reservationId.slice(0, 8)}...
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => navigate("/minha-conta")} variant="outline">
            Ir para Minha Conta
          </Button>
          <Button onClick={() => navigate("/")} className="bg-ocean-gradient text-primary-foreground">
            Voltar ao Início
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;

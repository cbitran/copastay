import { useState } from "react";
import { CreditCard, Loader2, ExternalLink, QrCode, Copy, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface PaymentFormProps {
  reservationId: string;
  totalPrice: number;
  userEmail: string;
  onSuccess: () => void;
  onSkip: () => void;
}

interface PixData {
  qr_code: string;
  qr_code_base64: string;
  ticket_url: string;
}

type PaymentMethod = "select" | "card" | "pix";

const PaymentForm = ({ reservationId, totalPrice, userEmail: _userEmail, onSuccess, onSkip }: PaymentFormProps) => {
  const [processing, setProcessing] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("select");
  const [pixData, setPixData] = useState<PixData | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCardCheckoutPayment = async () => {
    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-payment", {
        body: { reservation_id: reservationId },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.url) {
        window.open(data.url, "_blank");
        toast.success("Redirecionando para o pagamento...");
        setTimeout(() => onSuccess(), 2000);
      } else {
        throw new Error("URL de pagamento não recebida");
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao iniciar pagamento");
    } finally {
      setProcessing(false);
    }
  };

  const handlePixPayment = async () => {
    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("process-payment", {
        body: {
          reservation_id: reservationId,
          payment_method: "pix",
          payer_email: userEmail,
          description: `Reserva Copacabana Stay`,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.details || data.error);

      if (data?.pix) {
        setPixData(data.pix);
        toast.success("QR Code Pix gerado!");
      } else if (data?.payment_status === "approved") {
        toast.success("Pagamento aprovado!");
        onSuccess();
      } else {
        throw new Error("Dados do Pix não recebidos");
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao gerar Pix");
    } finally {
      setProcessing(false);
    }
  };

  const copyPixCode = async () => {
    if (!pixData?.qr_code) return;
    try {
      await navigator.clipboard.writeText(pixData.qr_code);
      setCopied(true);
      toast.success("Código Pix copiado!");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("Erro ao copiar");
    }
  };

  // Method selection screen
  if (method === "select") {
    return (
      <div className="space-y-4">
        <div className="bg-muted/30 rounded-xl p-3 flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="font-bold text-primary">R$ {totalPrice.toFixed(2)}</span>
        </div>

        <p className="text-sm text-center text-muted-foreground">Escolha a forma de pagamento:</p>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setMethod("card")}
            className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:border-primary hover:bg-primary/5 transition-all"
          >
            <CreditCard size={24} className="text-primary" />
            <span className="text-sm font-medium text-foreground">Cartão</span>
            <span className="text-[10px] text-muted-foreground">Crédito / Débito</span>
          </button>
          <button
            onClick={() => { setMethod("pix"); handlePixPayment(); }}
            className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:border-primary hover:bg-primary/5 transition-all"
          >
            <QrCode size={24} className="text-primary" />
            <span className="text-sm font-medium text-foreground">Pix</span>
            <span className="text-[10px] text-muted-foreground">Pagamento instantâneo</span>
          </button>
        </div>

        <button
          onClick={onSkip}
          className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-2"
        >
          Pagar depois (combinar com o anfitrião)
        </button>
      </div>
    );
  }

  // Pix QR code screen
  if (method === "pix" && pixData) {
    return (
      <div className="space-y-4">
        <div className="bg-muted/30 rounded-xl p-3 flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Total via Pix</span>
          <span className="font-bold text-primary">R$ {totalPrice.toFixed(2)}</span>
        </div>

        <div className="flex flex-col items-center gap-3 py-2">
          {pixData.qr_code_base64 && (
            <img
              src={`data:image/png;base64,${pixData.qr_code_base64}`}
              alt="QR Code Pix"
              className="w-48 h-48 rounded-lg border border-border"
            />
          )}
          <p className="text-xs text-muted-foreground text-center">
            Escaneie o QR Code com o app do seu banco
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Ou copie o código Pix:</p>
          <div className="flex gap-2">
            <input
              readOnly
              value={pixData.qr_code}
              className="flex-1 text-xs bg-muted border border-border rounded-lg px-3 py-2 text-foreground truncate"
            />
            <Button variant="outline" size="sm" onClick={copyPixCode} className="shrink-0">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
          <Clock size={14} className="text-primary shrink-0" />
          <span>O Pix expira em <strong>30 minutos</strong>. Após o pagamento, a confirmação é automática.</span>
        </div>

        <button
          onClick={() => { setMethod("select"); setPixData(null); }}
          className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-2"
        >
          ← Voltar e escolher outro método
        </button>
      </div>
    );
  }

  // Pix loading
  if (method === "pix" && !pixData) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-3">
        <Loader2 size={32} className="animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Gerando QR Code Pix...</p>
      </div>
    );
  }

  // Card payment screen (Mercado Pago Checkout)
  return (
    <div className="space-y-4">
      <div className="bg-muted/30 rounded-xl p-3 flex justify-between items-center">
        <span className="text-sm text-muted-foreground">Total</span>
        <span className="font-bold text-primary">R$ {totalPrice.toFixed(2)}</span>
      </div>

      <div className="flex items-center gap-2 justify-center text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary shrink-0"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        <span>Você será direcionado para o <strong>checkout seguro</strong> do Mercado Pago para concluir o pagamento.</span>
      </div>

      <Button
        onClick={handleCardCheckoutPayment}
        disabled={processing}
        className="w-full bg-ocean-gradient text-primary-foreground"
        size="lg"
      >
        {processing ? (
          <><Loader2 size={16} className="mr-2 animate-spin" />Processando...</>
        ) : (
          <><CreditCard size={16} className="mr-2" />Pagar com Cartão<ExternalLink size={14} className="ml-2" /></>
        )}
      </Button>

      <button
        onClick={() => setMethod("select")}
        className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-2"
      >
        ← Voltar e escolher outro método
      </button>
    </div>
  );
};

export default PaymentForm;

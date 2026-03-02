import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Bot, User, CreditCard, Loader2, ExternalLink, CalendarDays, Users, Moon, QrCode, Copy, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface BookingProposal {
  check_in: string;
  check_out: string;
  guests: number;
  nights: number;
  nightly_rate: number;
  total_nights: number;
  cleaning_fee: number;
  service_fee: number;
  total_price: number;
}

interface VirtualAssistantProps {
  isOpen: boolean;
  onToggle: () => void;
}

const RESERVA_REGEX = /\[RESERVA\](.*?)\[\/RESERVA\]/s;

function parseBookingProposal(content: string): { text: string; proposal: BookingProposal | null } {
  const match = content.match(RESERVA_REGEX);
  if (!match) return { text: content, proposal: null };
  try {
    const proposal = JSON.parse(match[1]) as BookingProposal;
    const text = content.replace(RESERVA_REGEX, "").trim();
    return { text, proposal };
  } catch {
    return { text: content, proposal: null };
  }
}

const BookingCard = ({ proposal }: { proposal: BookingProposal }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);
  const [showMethodSelect, setShowMethodSelect] = useState(false);
  const [pixData, setPixData] = useState<{ qr_code: string; qr_code_base64: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [reservationId, setReservationId] = useState<string | null>(null);

  const createReservation = async () => {
    if (!user) {
      toast.info("Faça login ou cadastre-se para continuar com a reserva");
      navigate("/auth");
      return null;
    }

    const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
    if (!profile?.full_name?.trim()) {
      toast.info("Complete seu cadastro antes de reservar");
      navigate("/minha-conta");
      return null;
    }

    const { data: reservation, error } = await supabase.from("reservations").insert({
      user_id: user.id,
      check_in: proposal.check_in,
      check_out: proposal.check_out,
      guests: proposal.guests,
      total_price: proposal.total_price,
      cleaning_fee: proposal.cleaning_fee,
      service_fee: proposal.service_fee,
      status: "pending",
    }).select().single();
    if (error) throw error;

    supabase.functions.invoke("send-reservation-notification", {
      body: {
        reservation_id: reservation.id,
        check_in: proposal.check_in,
        check_out: proposal.check_out,
        guests: proposal.guests,
        total_price: proposal.total_price,
        cleaning_fee: proposal.cleaning_fee,
        service_fee: proposal.service_fee,
        client_email: user.email || "",
        client_name: profile.full_name || "Hóspede",
      },
    }).catch(console.error);

    setReservationId(reservation.id);
    return reservation.id;
  };

  const handleReserve = () => {
    setShowMethodSelect(true);
  };

  const handleCardPayment = async () => {
    setProcessing(true);
    try {
      let resId = reservationId;
      if (!resId) {
        resId = await createReservation();
        if (!resId) return;
      }

      const { data: paymentData, error: paymentError } = await supabase.functions.invoke("create-payment", {
        body: { reservation_id: resId },
      });

      if (paymentError) throw paymentError;
      if (paymentData?.error) throw new Error(paymentData.error);

      if (paymentData?.url) {
        toast.success("Reserva criada! Redirecionando para o pagamento...");
        setDone(true);
        window.open(paymentData.url, "_blank");
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao criar reserva");
    } finally {
      setProcessing(false);
    }
  };

  const handlePixPayment = async () => {
    setProcessing(true);
    try {
      let resId = reservationId;
      if (!resId) {
        resId = await createReservation();
        if (!resId) return;
      }

      const { data, error } = await supabase.functions.invoke("process-payment", {
        body: {
          reservation_id: resId,
          payment_method: "pix",
          payer_email: user?.email || "",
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
        setDone(true);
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
    } catch { toast.error("Erro ao copiar"); }
  };

  const formatDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

  return (
    <div className="mt-2 bg-primary/5 border border-primary/20 rounded-xl p-3 space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
        <CalendarDays size={13} />
        Proposta de Reserva
      </div>
      <div className="space-y-1 text-xs text-foreground">
        <div className="flex justify-between"><span className="text-muted-foreground">Check-in</span><span className="font-medium">{formatDate(proposal.check_in)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Check-out</span><span className="font-medium">{formatDate(proposal.check_out)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground flex items-center gap-1"><Users size={11} />Hóspedes</span><span className="font-medium">{proposal.guests}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground flex items-center gap-1"><Moon size={11} />{proposal.nights} noite{proposal.nights > 1 ? "s" : ""}</span><span>R$ {proposal.total_nights.toFixed(2)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Taxa de limpeza</span><span>R$ {proposal.cleaning_fee.toFixed(2)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Taxa de serviço</span><span>R$ {proposal.service_fee.toFixed(2)}</span></div>
        <div className="border-t border-primary/20 pt-1 flex justify-between font-bold text-primary">
          <span>Total</span><span>R$ {proposal.total_price.toFixed(2)}</span>
        </div>
      </div>

      {done ? (
        <div className="text-center text-xs text-primary font-medium py-2">
          ✓ Reserva criada! Verifique a aba de pagamento.
        </div>
      ) : pixData ? (
        <div className="space-y-2">
          {pixData.qr_code_base64 && (
            <div className="flex justify-center">
              <img src={`data:image/png;base64,${pixData.qr_code_base64}`} alt="QR Code Pix" className="w-32 h-32 rounded-lg border border-border" />
            </div>
          )}
          <p className="text-[10px] text-muted-foreground text-center">Escaneie o QR Code com o app do seu banco</p>
          <div className="flex gap-1">
            <input readOnly value={pixData.qr_code} className="flex-1 text-[10px] bg-muted border border-border rounded-lg px-2 py-1.5 text-foreground truncate" />
            <button onClick={copyPixCode} className="shrink-0 p-1.5 rounded-lg border border-border hover:bg-muted">
              {copied ? <Check size={12} /> : <Copy size={12} />}
            </button>
          </div>
        </div>
      ) : showMethodSelect && !processing ? (
        <div className="flex gap-2">
          <button onClick={handleCardPayment} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-all">
            <CreditCard size={16} className="text-primary" />
            <span className="text-[10px] font-medium">Cartão</span>
          </button>
          <button onClick={handlePixPayment} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-all">
            <QrCode size={16} className="text-primary" />
            <span className="text-[10px] font-medium">Pix</span>
          </button>
        </div>
      ) : processing ? (
        <div className="flex items-center justify-center gap-1.5 py-2 text-xs text-muted-foreground">
          <Loader2 size={13} className="animate-spin" /> Processando...
        </div>
      ) : (
        <button
          onClick={handleReserve}
          disabled={processing}
          className="w-full flex items-center justify-center gap-1.5 bg-ocean-gradient text-primary-foreground rounded-lg py-2 text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <CreditCard size={13} />Reservar e Pagar
        </button>
      )}
    </div>
  );
};

const VirtualAssistant = ({ isOpen, onToggle }: VirtualAssistantProps) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [greetingSet, setGreetingSet] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Set personalized greeting based on auth status
  useEffect(() => {
    if (greetingSet) return;
    
    const setGreeting = async () => {
      let greeting: string;
      if (user) {
        const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
        const firstName = profile?.full_name?.trim()?.split(" ")[0];
        if (firstName) {
          greeting = `Olá, ${firstName}! Que bom ter você de volta! 😊 Como posso ajudá-lo hoje?`;
        } else {
          greeting = "Olá! Que bom ter você de volta! 😊 Como posso ajudá-lo hoje?";
        }
      } else {
        greeting = "Olá! Seja muito bem-vindo ao CopacabanaStay! 😊 Em que posso ajudá-lo hoje?";
      }
      setMessages([{ role: "assistant", content: greeting }]);
      setGreetingSet(true);
    };

    setGreeting();
  }, [user, greetingSet]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Message = { role: "user", content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      // Get user name if logged in
      let userName: string | null = null;
      if (user) {
        const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
        userName = profile?.full_name?.trim() || null;
      }

      const { data, error } = await supabase.functions.invoke("chat-assistant", {
        body: { 
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
          isLoggedIn: !!user,
          userName,
        },
      });

      if (error) {
        const backendMessage = (data as any)?.error;
        throw new Error(backendMessage || error.message || "Erro ao chamar assistente");
      }

      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (error) {
      const errMsg =
        (error as any)?.message ||
        "Desculpe, ocorreu um erro. Tente novamente ou entre em contato pelo WhatsApp.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: errMsg },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* FAB */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            onClick={onToggle}
            className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-ocean-gradient shadow-ocean flex items-center justify-center text-primary-foreground hover:opacity-90 transition-opacity"
            aria-label="Abrir assistente virtual"
          >
            <MessageCircle size={24} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-2rem)] h-[500px] max-h-[calc(100vh-6rem)] bg-card rounded-2xl shadow-ocean border border-border/50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-ocean-gradient px-4 py-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Bot size={20} className="text-primary-foreground" />
                <div>
                  <h3 className="text-sm font-semibold text-primary-foreground">Assistente CopacabanaStay</h3>
                  <p className="text-xs text-primary-foreground/70">Online agora</p>
                </div>
              </div>
              <button onClick={onToggle} className="text-primary-foreground/80 hover:text-primary-foreground">
                <X size={18} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => {
                const { text, proposal } = msg.role === "assistant" ? parseBookingProposal(msg.content) : { text: msg.content, proposal: null };

                return (
                  <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    {msg.role === "assistant" && (
                      <div className="w-7 h-7 rounded-full bg-ocean-gradient flex items-center justify-center shrink-0 mt-1">
                        <Bot size={14} className="text-primary-foreground" />
                      </div>
                    )}
                    <div className="max-w-[75%]">
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground rounded-br-md"
                            : "bg-muted text-foreground rounded-bl-md"
                        }`}
                      >
                        {msg.role === "assistant" ? (
                          <div className="prose prose-sm max-w-none [&>p]:m-0">
                            <ReactMarkdown>{text}</ReactMarkdown>
                          </div>
                        ) : (
                          msg.content
                        )}
                      </div>
                      {proposal && <BookingCard proposal={proposal} />}
                    </div>
                    {msg.role === "user" && (
                      <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center shrink-0 mt-1">
                        <User size={14} className="text-accent-foreground" />
                      </div>
                    )}
                  </div>
                );
              })}
              {loading && (
                <div className="flex gap-2">
                  <div className="w-7 h-7 rounded-full bg-ocean-gradient flex items-center justify-center shrink-0">
                    <Bot size={14} className="text-primary-foreground" />
                  </div>
                  <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-border shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Digite sua pergunta..."
                  className="flex-1 bg-muted border-none rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="w-10 h-10 rounded-xl bg-ocean-gradient text-primary-foreground flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default VirtualAssistant;

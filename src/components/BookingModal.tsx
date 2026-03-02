import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Users, Moon, CreditCard, MessageCircle } from "lucide-react";
import PaymentForm from "@/components/PaymentForm";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface AvailabilityData {
  date: string;
  is_available: boolean;
  price_per_night: number;
  min_nights: number;
}

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

type Step = "dates" | "details" | "summary" | "payment";

const BookingModal = ({ isOpen, onClose }: BookingModalProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availability, setAvailability] = useState<Record<string, AvailabilityData>>({});
  const [reservedDates, setReservedDates] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  // Booking state
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [guests, setGuests] = useState(1);
  const [specialRequests, setSpecialRequests] = useState("");
  const [step, setStep] = useState<Step>("dates");
  const [submitting, setSubmitting] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [createdReservationId, setCreatedReservationId] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (!isOpen) return;
    setStep("dates");
    setCheckIn(null);
    setCheckOut(null);
    setGuests(1);
    setSpecialRequests("");
    setCreatedReservationId(null);
    fetchAvailability();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    fetchAvailability();
  }, [currentMonth]);

  useEffect(() => {
    if (user) checkProfile();
  }, [user]);

  const checkProfile = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("full_name, cpf").eq("user_id", user.id).maybeSingle();
    setHasProfile(!!(data?.full_name && data.full_name.trim()));
  };

  const fetchAvailability = async () => {
    setLoading(true);
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const startDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
    const nextMonth = new Date(year, month + 2, 0);
    const endDate = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}-${nextMonth.getDate()}`;

    const [availRes, reservationsRes] = await Promise.all([
      supabase
        .from("availability")
        .select("*")
        .gte("date", startDate)
        .lte("date", endDate),
      supabase
        .from("reservations")
        .select("check_in, check_out, status")
        .in("status", ["pending", "confirmed"])
        .or(`check_in.lte.${endDate},check_out.gte.${startDate}`),
    ]);

    const map: Record<string, AvailabilityData> = {};
    availRes.data?.forEach((d) => { map[d.date] = d; });
    setAvailability(map);

    // Build set of reserved dates from active reservations
    const reserved = new Set<string>();
    reservationsRes.data?.forEach((r) => {
      const start = new Date(r.check_in + "T12:00:00");
      const end = new Date(r.check_out + "T12:00:00");
      const d = new Date(start);
      while (d < end) {
        reserved.add(d.toISOString().split("T")[0]);
        d.setDate(d.getDate() + 1);
      }
    });
    setReservedDates(reserved);
    setLoading(false);
  };

  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = Array(firstDay).fill(null);
    for (let i = 1; i <= totalDays; i++) days.push(i);
    return days;
  };

  const getDateKey = (day: number) => {
    const m = currentMonth.getMonth() + 1;
    return `${currentMonth.getFullYear()}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  const isDateAvailable = (key: string) => {
    if (key <= today) return false;
    if (reservedDates.has(key)) return false;
    const info = availability[key];
    return info ? info.is_available : true;
  };

  const isInRange = (key: string) => {
    if (!checkIn || !checkOut) return false;
    return key > checkIn && key < checkOut;
  };

  const handleDateClick = (key: string) => {
    if (!isDateAvailable(key)) return;

    if (!checkIn || (checkIn && checkOut)) {
      // Start new selection
      setCheckIn(key);
      setCheckOut(null);
    } else {
      // Set checkout
      if (key <= checkIn) {
        setCheckIn(key);
        setCheckOut(null);
      } else {
        // Check all dates in range are available
        const start = new Date(checkIn + "T12:00:00");
        const end = new Date(key + "T12:00:00");
        const d = new Date(start);
        let allAvailable = true;
        while (d <= end) {
          const dk = d.toISOString().split("T")[0];
          if (dk !== key && !isDateAvailable(dk) && dk !== checkIn) {
            allAvailable = false;
            break;
          }
          d.setDate(d.getDate() + 1);
        }
        if (!allAvailable) {
          toast.error("Existem datas indisponíveis no período selecionado");
          return;
        }
        setCheckOut(key);
      }
    }
  };

  // Calculate pricing
  const { nights, totalNights, priceBreakdown, totalPrice, cleaningFee, serviceFee } = useMemo(() => {
    if (!checkIn || !checkOut) return { nights: 0, totalNights: 0, priceBreakdown: [] as { date: string; price: number }[], totalPrice: 0, cleaningFee: 0, serviceFee: 0 };

    const breakdown: { date: string; price: number }[] = [];
    const start = new Date(checkIn + "T12:00:00");
    const end = new Date(checkOut + "T12:00:00");
    const d = new Date(start);
    while (d < end) {
      const dk = d.toISOString().split("T")[0];
      const info = availability[dk];
      breakdown.push({ date: dk, price: info?.price_per_night || 350 });
      d.setDate(d.getDate() + 1);
    }

    const nightsTotal = breakdown.reduce((sum, b) => sum + b.price, 0);
    const cleaning = 150;
    const service = Math.round(nightsTotal * 0.05);

    return {
      nights: breakdown.length,
      totalNights: nightsTotal,
      priceBreakdown: breakdown,
      totalPrice: nightsTotal + cleaning + service,
      cleaningFee: cleaning,
      serviceFee: service,
    };
  }, [checkIn, checkOut, availability]);

  // Check min nights
  const minNightsRequired = useMemo(() => {
    if (!checkIn) return 2;
    const info = availability[checkIn];
    return info?.min_nights || 2;
  }, [checkIn, availability]);

  const canProceed = checkIn && checkOut && nights >= minNightsRequired;

  const handleProceed = () => {
    if (!user) {
      toast.info("Faça login ou cadastre-se para continuar com a reserva");
      onClose();
      navigate("/auth");
      return;
    }
    if (!hasProfile) {
      toast.info("Complete seu cadastro antes de reservar");
      onClose();
      navigate("/minha-conta");
      return;
    }
    setStep("details");
  };

  const handleConfirm = () => {
    setStep("summary");
  };

  const handleSubmitReservation = async () => {
    if (!user || !checkIn || !checkOut) return;
    setSubmitting(true);
    try {
      const { data: reservation, error } = await supabase.from("reservations").insert({
        user_id: user.id,
        check_in: checkIn,
        check_out: checkOut,
        guests,
        total_price: totalPrice,
        cleaning_fee: cleaningFee,
        service_fee: serviceFee,
        special_requests: specialRequests || null,
        status: "pending",
      }).select().single();
      if (error) throw error;

      // Send email notifications (non-blocking)
      const userEmail = user.email || "";
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
      supabase.functions.invoke("send-reservation-notification", {
        body: {
          reservation_id: reservation.id,
          check_in: checkIn,
          check_out: checkOut,
          guests,
          total_price: totalPrice,
          cleaning_fee: cleaningFee,
          service_fee: serviceFee,
          special_requests: specialRequests || null,
          client_email: userEmail,
          client_name: profile?.full_name || "Hóspede",
        },
      }).catch((err) => console.error("Notification error:", err));

      toast.success("Reserva criada com sucesso!", {
        duration: 5000,
        style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" },
      });
      setCreatedReservationId(reservation.id);
      setStep("payment");
    } catch (err: any) {
      toast.error("Erro ao criar reserva: " + (err.message || "Tente novamente"));
    } finally {
      setSubmitting(false);
    }
  };

  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-2xl shadow-ocean border border-border/50 w-full max-w-lg overflow-hidden max-h-[90vh] overflow-y-auto relative"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card z-10">
              <div className="flex items-center gap-2">
                {step !== "dates" && step !== "payment" && (
                  <button onClick={() => setStep(step === "summary" ? "details" : "dates")} className="text-muted-foreground hover:text-foreground">
                    <ChevronLeft size={20} />
                  </button>
                )}
                <h3 className="font-display text-lg font-bold text-foreground">
                  {step === "dates" ? "Escolha suas Datas" : step === "details" ? "Detalhes da Reserva" : step === "summary" ? "Resumo da Reserva" : "Pagamento"}
                </h3>
              </div>
              <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
                <X size={20} />
              </button>
            </div>

            {/* Step indicator */}
            <div className="px-6 py-3 flex gap-2">
              {["dates", "details", "summary", "payment"].map((s, i) => (
                <div key={s} className={`h-1 flex-1 rounded-full transition-colors ${
                  i <= ["dates", "details", "summary", "payment"].indexOf(step) ? "bg-primary" : "bg-muted"
                }`} />
              ))}
            </div>

            {/* STEP 1: Date Selection */}
            {step === "dates" && (
              <div className="px-6 pb-6">
                {/* Selection info */}
                <div className="flex items-center gap-4 mb-4 text-sm">
                  <div className={`flex-1 rounded-lg p-2 border text-center ${checkIn ? "border-primary bg-primary/5 text-primary font-medium" : "border-border text-muted-foreground"}`}>
                    {checkIn ? new Date(checkIn + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "Check-in"}
                  </div>
                  <span className="text-muted-foreground">→</span>
                  <div className={`flex-1 rounded-lg p-2 border text-center ${checkOut ? "border-primary bg-primary/5 text-primary font-medium" : "border-border text-muted-foreground"}`}>
                    {checkOut ? new Date(checkOut + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "Check-out"}
                  </div>
                </div>

                {/* Month nav */}
                <div className="flex items-center justify-between mb-3">
                  <button onClick={prevMonth} className="p-1 hover:bg-muted rounded-lg">
                    <ChevronLeft size={18} className="text-foreground" />
                  </button>
                  <span className="font-display font-semibold text-foreground text-sm">
                    {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                  </span>
                  <button onClick={nextMonth} className="p-1 hover:bg-muted rounded-lg">
                    <ChevronRight size={18} className="text-foreground" />
                  </button>
                </div>

                {/* Calendar */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {DAYS.map((d) => (
                    <div key={d} className="text-center text-[10px] font-medium text-muted-foreground py-1">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {getDaysInMonth().map((day, i) => {
                    if (!day) return <div key={`empty-${i}`} />;
                    const key = getDateKey(day);
                    const info = availability[key];
                    const isPast = key <= today;
                    const available = isDateAvailable(key);
                    const isCheckIn = key === checkIn;
                    const isCheckOut = key === checkOut;
                    const inRange = isInRange(key);
                    const price = info?.price_per_night;

                    return (
                      <button
                        key={key}
                        disabled={isPast || !available}
                        onClick={() => handleDateClick(key)}
                        className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs transition-all ${
                          isPast
                            ? "text-muted-foreground/30 cursor-not-allowed"
                            : isCheckIn || isCheckOut
                            ? "bg-primary text-primary-foreground font-bold shadow-sm"
                            : inRange
                            ? "bg-primary/15 text-primary font-medium"
                            : available
                            ? "hover:bg-primary/10 text-foreground cursor-pointer"
                            : "bg-destructive/10 text-destructive/40 line-through cursor-not-allowed"
                        }`}
                      >
                        <span>{day}</span>
                        {price && !isPast && available && (
                          <span className="text-[8px] mt-0.5 opacity-60">R${price}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex items-center gap-3 mt-3 text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-primary" /> Selecionado</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-primary/15" /> Período</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-destructive/10" /> Indisponível</span>
                </div>

                {/* Min nights warning */}
                {checkIn && !checkOut && (
                  <p className="text-xs text-muted-foreground mt-2">
                    <Moon size={12} className="inline mr-1" />
                    Mínimo de {minNightsRequired} noite{minNightsRequired > 1 ? "s" : ""}
                  </p>
                )}

                {/* Price preview */}
                {canProceed && (
                  <div className="mt-4 p-3 bg-primary/5 rounded-xl border border-primary/20">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{nights} noite{nights > 1 ? "s" : ""}</span>
                      <span className="font-semibold text-foreground">R$ {totalPrice.toFixed(2)}</span>
                    </div>
                  </div>
                )}

                {checkIn && checkOut && nights < minNightsRequired && (
                  <p className="text-xs text-destructive mt-2">Mínimo de {minNightsRequired} noites para este período.</p>
                )}

                <Button onClick={handleProceed} disabled={!canProceed} className="w-full mt-4 bg-ocean-gradient text-primary-foreground">
                  Continuar
                </Button>
              </div>
            )}

            {/* STEP 2: Details */}
            {step === "details" && (
              <div className="px-6 pb-6 space-y-4">
                <div>
                  <Label>Número de hóspedes</Label>
                  <div className="flex items-center gap-3 mt-1">
                    <Button variant="outline" size="icon" onClick={() => setGuests(Math.max(1, guests - 1))} disabled={guests <= 1}>-</Button>
                    <span className="text-lg font-semibold w-8 text-center">{guests}</span>
                    <Button variant="outline" size="icon" onClick={() => setGuests(Math.min(6, guests + 1))} disabled={guests >= 6}>+</Button>
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><Users size={14} /> máx. 6</span>
                  </div>
                </div>

                <div>
                  <Label>Pedidos especiais (opcional)</Label>
                  <Textarea
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Chegada tardia, berço extra, etc."
                    className="mt-1"
                    rows={3}
                  />
                </div>

                <Button onClick={handleConfirm} className="w-full bg-ocean-gradient text-primary-foreground">
                  Ver Resumo
                </Button>
              </div>
            )}

            {/* STEP 3: Summary & Payment */}
            {step === "summary" && (
              <div className="px-6 pb-6 space-y-4">
                <div className="bg-muted/50 rounded-xl p-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Check-in</span>
                    <span className="font-medium">{checkIn && new Date(checkIn + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Check-out</span>
                    <span className="font-medium">{checkOut && new Date(checkOut + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Hóspedes</span>
                    <span className="font-medium">{guests}</span>
                  </div>
                  {specialRequests && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Pedidos:</span>
                      <p className="text-foreground mt-1 text-xs">{specialRequests}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{nights} noite{nights > 1 ? "s" : ""}</span>
                    <span>R$ {totalNights.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Taxa de limpeza</span>
                    <span>R$ {cleaningFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Taxa de serviço</span>
                    <span>R$ {serviceFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold border-t pt-2">
                    <span>Total</span>
                    <span className="text-primary">R$ {totalPrice.toFixed(2)}</span>
                  </div>
                </div>

                <Button
                  onClick={handleSubmitReservation}
                  disabled={submitting}
                  className="w-full bg-ocean-gradient text-primary-foreground"
                  size="lg"
                >
                  <CreditCard size={16} className="mr-2" />
                  {submitting ? "Processando..." : "Confirmar Reserva"}
                </Button>

                <a
                  href={`https://wa.me/5521999999999?text=${encodeURIComponent(
                    `Olá! Tenho interesse em reservar o apartamento.\n📅 Check-in: ${checkIn && new Date(checkIn + "T12:00:00").toLocaleDateString("pt-BR")}\n📅 Check-out: ${checkOut && new Date(checkOut + "T12:00:00").toLocaleDateString("pt-BR")}\n👥 Hóspedes: ${guests}\n💰 Total: R$ ${totalPrice.toFixed(2)}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-[hsl(var(--primary))]/20 bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366]/20 transition-colors py-3 text-sm font-semibold"
                >
                  <MessageCircle size={16} />
                  Falar pelo WhatsApp antes de reservar
                </a>

                <p className="text-[10px] text-muted-foreground text-center">
                  Sua reserva ficará como "pendente" até a confirmação do anfitrião. O pagamento será combinado diretamente.
                </p>
              </div>
            )}

            {/* STEP 4: Payment */}
            {step === "payment" && createdReservationId && (
              <div className="px-6 pb-6">
                <PaymentForm
                  reservationId={createdReservationId}
                  totalPrice={totalPrice}
                  userEmail={user?.email || ""}
                  onSuccess={() => {
                    toast.success("Processo concluído!", {
                      style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" },
                    });
                    onClose();
                  }}
                  onSkip={() => {
                    toast.info("Reserva criada! O pagamento será combinado com o anfitrião.");
                    onClose();
                  }}
                />
              </div>
            )}

            {loading && (
              <div className="absolute inset-0 bg-card/50 flex items-center justify-center rounded-2xl">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BookingModal;

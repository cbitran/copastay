import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, User, Calendar, CreditCard, Star, LogOut, Crown, ExternalLink, Loader2, Clock, XCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import ProfileForm from "@/components/profile/ProfileForm";

const PayButton = ({ reservationId }: { reservationId: string }) => {
  const [processing, setProcessing] = useState(false);
  const handlePay = async () => {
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
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao iniciar pagamento");
    } finally {
      setProcessing(false);
    }
  };
  return (
    <Button size="sm" onClick={handlePay} disabled={processing} className="bg-ocean-gradient text-primary-foreground">
      {processing ? <><Loader2 size={14} className="mr-1 animate-spin" />Processando...</> : <><CreditCard size={14} className="mr-1" />Pagar agora<ExternalLink size={12} className="ml-1" /></>}
    </Button>
  );
};

const MyAccount = () => {
  const navigate = useNavigate();
  const { user, loading, isAdmin, signOut } = useAuth();
  const [reservations, setReservations] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [completedReservations, setCompletedReservations] = useState<any[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewReservationId, setReviewReservationId] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [cancellationPolicy, setCancellationPolicy] = useState<{ hours_before: number | null; penalty_percent: number | null }>({ hours_before: null, penalty_percent: null });
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate("/auth");
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchReservations();
      fetchPayments();
      fetchReviews();
      fetchCancellationPolicy();
    }
  }, [user]);

  const fetchCancellationPolicy = async () => {
    const { data } = await supabase
      .from("landing_content")
      .select("content")
      .eq("section", "cancellation_policy")
      .maybeSingle();
    if (data?.content) {
      setCancellationPolicy(data.content as any);
    }
  };

  const handleCancelReservation = async (reservation: any) => {
    const checkInDate = new Date(reservation.check_in + "T14:00:00");
    const now = new Date();
    const hoursUntilCheckin = (checkInDate.getTime() - now.getTime()) / 3600000;
    const { hours_before, penalty_percent } = cancellationPolicy;
    const hasPenalty = hours_before && penalty_percent && hoursUntilCheckin < hours_before;
    const penaltyAmount = hasPenalty ? Number(reservation.total_price) * (penalty_percent / 100) : 0;

    const message = hasPenalty
      ? `Cancelamento com menos de ${hours_before}h antes do check-in.\n\nSerá cobrada uma taxa de ${penalty_percent}% (R$ ${penaltyAmount.toFixed(2)}).\n\nDeseja confirmar o cancelamento?`
      : "Tem certeza que deseja cancelar esta reserva?";

    if (!confirm(message)) return;

    setCancellingId(reservation.id);
    try {
      const { error } = await supabase
        .from("reservations")
        .update({ status: "cancelled" })
        .eq("id", reservation.id);
      if (error) throw error;

      // Send cancellation email
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", user!.id).maybeSingle();
      supabase.functions.invoke("send-reservation-notification", {
        body: {
          reservation_id: reservation.id,
          check_in: reservation.check_in,
          check_out: reservation.check_out,
          guests: reservation.guests,
          total_price: reservation.total_price,
          cleaning_fee: reservation.cleaning_fee,
          service_fee: reservation.service_fee,
          client_name: profile?.full_name || "Hóspede",
          client_email: "",
          type: "cancelled",
        },
      }).catch(console.error);

      toast.success(
        hasPenalty
          ? `Reserva cancelada. Taxa de cancelamento: R$ ${penaltyAmount.toFixed(2)}`
          : "Reserva cancelada com sucesso",
        { style: { background: '#22c55e', color: '#fff', border: 'none' } }
      );
      fetchReservations();
    } catch {
      toast.error("Erro ao cancelar reserva");
    } finally {
      setCancellingId(null);
    }
  };

  const fetchReservations = async () => {
    const { data } = await supabase
      .from("reservations")
      .select("*")
      .eq("user_id", user!.id)
      .neq("status", "cancelled")
      .order("created_at", { ascending: false });
    setReservations(data || []);
  };

  const fetchPayments = async () => {
    const { data } = await supabase
      .from("payments")
      .select("*, reservations(check_in, check_out)")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false });
    setPayments(data || []);
  };

  const fetchReviews = async () => {
    const { data } = await supabase
      .from("reviews")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false });
    setReviews(data || []);
    
    // Get completed reservations without reviews
    const { data: completed } = await supabase
      .from("reservations")
      .select("*")
      .eq("user_id", user!.id)
      .eq("status", "completed")
      .order("check_out", { ascending: false });
    const reviewedIds = new Set((data || []).map((r: any) => r.reservation_id));
    setCompletedReservations((completed || []).filter((r: any) => !reviewedIds.has(r.id)));
  };

  const submitReview = async () => {
    if (!user || !reviewReservationId) return;
    setSubmittingReview(true);
    try {
      const { error } = await supabase.from("reviews").insert({
        user_id: user.id,
        reservation_id: reviewReservationId,
        rating: reviewRating,
        comment: reviewComment || null,
      });
      if (error) throw error;
      toast.success("Avaliação enviada! Obrigado pelo feedback.", { style: { background: '#22c55e', color: '#fff', border: 'none' } });
      setReviewReservationId(null);
      setReviewRating(5);
      setReviewComment("");
      fetchReviews();
    } catch {
      toast.error("Erro ao enviar avaliação");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
    completed: "bg-blue-100 text-blue-800",
    paid: "bg-green-100 text-green-800",
    failed: "bg-red-100 text-red-800",
    refunded: "bg-gray-100 text-gray-800",
  };

  const statusLabels: Record<string, string> = {
    pending: "Pendente",
    confirmed: "Confirmada",
    cancelled: "Cancelada",
    completed: "Concluída",
    paid: "Pago",
    failed: "Falhou",
    refunded: "Reembolsado",
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 text-muted-foreground">
        <Loader2 size={18} className="animate-spin" />
        Carregando sua conta...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={18} />
            Voltar ao site
          </button>
          <Button variant="ghost" onClick={handleSignOut} className="text-destructive">
            <LogOut size={18} className="mr-2" />
            Sair
          </Button>
        </div>

        <div className="flex items-center gap-3 mb-2">
          <h1 className="font-display text-3xl font-bold">Minha Conta</h1>
          {isAdmin && (
            <button onClick={() => navigate("/admin")} className="flex items-center justify-center w-8 h-8 rounded-full border border-foreground/20 bg-background text-foreground hover:bg-muted transition-colors" title="Painel Admin">
              <Crown size={16} />
            </button>
          )}
        </div>
        <p className="text-muted-foreground mb-8">{user?.email}</p>

        <Tabs defaultValue="profile">
          <div className="overflow-x-auto pb-2 mb-6">
            <TabsList className="grid w-full min-w-[640px] grid-cols-4">
              <TabsTrigger value="profile" className="flex items-center gap-2">
                <User size={16} /> <span>Perfil</span>
              </TabsTrigger>
              <TabsTrigger value="reservations" className="flex items-center gap-2">
                <Calendar size={16} /> <span>Reservas</span>
              </TabsTrigger>
              <TabsTrigger value="payments" className="flex items-center gap-2">
                <CreditCard size={16} /> <span>Pagamentos</span>
              </TabsTrigger>
              <TabsTrigger value="reviews" className="flex items-center gap-2">
                <Star size={16} /> <span>Avaliações</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="profile">
            {user && <ProfileForm userId={user.id} />}
          </TabsContent>

          <TabsContent value="reservations">
            <Card>
              <CardHeader>
                <CardTitle>Minhas Reservas</CardTitle>
              </CardHeader>
              <CardContent>
                {reservations.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Nenhuma reserva encontrada.</p>
                ) : (
                  <div className="space-y-4">
                    {reservations.map((r) => {
                      const hasPendingPayment = r.status === "pending" && !payments.some((p: any) => p.reservation_id === r.id && p.status === "paid");
                      const hoursLeft = Math.max(0, (24 - (Date.now() - new Date(r.created_at).getTime()) / 3600000));
                      const canCancel = r.status === "pending" || r.status === "confirmed";
                      const checkInDate = new Date(r.check_in + "T14:00:00");
                      const hoursUntilCheckin = (checkInDate.getTime() - Date.now()) / 3600000;
                      const { hours_before, penalty_percent } = cancellationPolicy;
                      const willHavePenalty = canCancel && hours_before && penalty_percent && hoursUntilCheckin < hours_before;

                      return (
                      <div key={r.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">
                              {new Date(r.check_in).toLocaleDateString("pt-BR")} → {new Date(r.check_out).toLocaleDateString("pt-BR")}
                            </p>
                            <p className="text-sm text-muted-foreground">{r.guests} hóspede(s)</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">R$ {Number(r.total_price).toFixed(2)}</p>
                            <Badge className={statusColors[r.status] || ""}>{statusLabels[r.status] || r.status}</Badge>
                          </div>
                        </div>
                        {hasPendingPayment && (
                          <div className="mt-3 space-y-2">
                            <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
                              <Clock size={12} />
                              <span>Aguardando pagamento · {hoursLeft > 0 ? `${Math.floor(hoursLeft)}h restantes` : "Prazo expirado"}</span>
                            </div>
                            <PayButton reservationId={r.id} />
                          </div>
                        )}
                        {canCancel && (
                          <div className="mt-3 pt-3 border-t space-y-2">
                            {willHavePenalty && (
                              <div className="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded-lg p-2">
                                <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                                <span>Cancelamento com menos de {hours_before}h do check-in — será cobrada multa de {penalty_percent}% (R$ {(Number(r.total_price) * (penalty_percent! / 100)).toFixed(2)})</span>
                              </div>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              disabled={cancellingId === r.id}
                              onClick={() => handleCancelReservation(r)}
                            >
                              <XCircle size={14} className="mr-1" />
                              {cancellingId === r.id ? "Cancelando..." : "Cancelar Reserva"}
                            </Button>
                          </div>
                        )}
                      </div>
                    );})}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle>Meus Pagamentos</CardTitle>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Nenhum pagamento encontrado.</p>
                ) : (
                  <div className="space-y-4">
                    {payments.map((p) => (
                      <div key={p.id} className="border rounded-lg p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-medium">R$ {Number(p.amount).toFixed(2)}</p>
                          <p className="text-sm text-muted-foreground capitalize">{p.method?.replace("_", " ")}</p>
                        </div>
                        <Badge className={statusColors[p.status] || ""}>{statusLabels[p.status] || p.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reviews">
            <Card>
              <CardHeader>
                <CardTitle>Minhas Avaliações</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Pending reviews */}
                {completedReservations.length > 0 && (
                  <div className="space-y-4 mb-6">
                    <p className="text-sm font-medium text-primary">⭐ Estadias pendentes de avaliação:</p>
                    {completedReservations.map((r) => (
                      <div key={r.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-medium">
                            {new Date(r.check_in).toLocaleDateString("pt-BR")} → {new Date(r.check_out).toLocaleDateString("pt-BR")}
                          </p>
                          {reviewReservationId !== r.id ? (
                            <Button size="sm" variant="outline" onClick={() => setReviewReservationId(r.id)}>
                              Avaliar
                            </Button>
                          ) : null}
                        </div>
                        {reviewReservationId === r.id && (
                          <div className="space-y-3 pt-2 border-t">
                            <div>
                              <p className="text-sm text-muted-foreground mb-2">Sua nota:</p>
                              <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setReviewRating(star)}
                                    className={`text-2xl transition-colors ${star <= reviewRating ? "text-yellow-400" : "text-muted-foreground/30"}`}
                                  >
                                    ★
                                  </button>
                                ))}
                              </div>
                            </div>
                            <Textarea
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              placeholder="Conte como foi sua experiência..."
                              rows={3}
                            />
                            <div className="flex gap-2">
                              <Button size="sm" onClick={submitReview} disabled={submittingReview} className="bg-ocean-gradient text-primary-foreground">
                                {submittingReview ? "Enviando..." : "Enviar Avaliação"}
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setReviewReservationId(null)}>Cancelar</Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Existing reviews */}
                {reviews.length === 0 && completedReservations.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    Após completar uma estadia, você poderá avaliar sua experiência aqui.
                  </p>
                ) : reviews.length > 0 ? (
                  <div className="space-y-3">
                    {reviews.map((r) => (
                      <div key={r.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-yellow-400">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                            {r.comment && <p className="text-sm text-muted-foreground mt-1">{r.comment}</p>}
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {r.is_published ? "Publicada" : "Aguardando publicação"}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default MyAccount;

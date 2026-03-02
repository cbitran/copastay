import { useState, useEffect, useRef, useMemo } from "react";
import AvailabilityManager from "@/components/admin/AvailabilityManager";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft, LayoutDashboard, Calendar, Users, CreditCard,
  MessageSquare, HelpCircle, Tag, Star, TrendingUp, Bot, Palette, Save, Plus, Trash2,
  Upload, Image, Film, Eye, EyeOff, DollarSign, Pencil, Link, ChevronDown, ChevronUp, Search, Send, Shield, MapPin,
} from "lucide-react";

// Admin Assistant Preview Component
const AdminAssistantPreview = () => {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Olá! É um prazer ter você por aqui. Como posso ajudá-lo?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const userMsg = { role: "user" as const, content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("chat-assistant", {
        body: { messages: newMessages.map((m) => ({ role: m.role, content: m.content })) },
      });
      if (error) throw error;
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Erro ao processar. Tente novamente." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[500px] border rounded-xl overflow-hidden bg-muted/20">
      <div className="bg-ocean-gradient px-4 py-3 flex items-center gap-2 shrink-0">
        <Bot size={18} className="text-primary-foreground" />
        <span className="text-sm font-semibold text-primary-foreground">Assistente CopacabanaStay</span>
        <Badge variant="outline" className="text-[10px] ml-auto border-primary-foreground/30 text-primary-foreground/70">Preview</Badge>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && (
              <div className="w-6 h-6 rounded-full bg-ocean-gradient flex items-center justify-center shrink-0 mt-1">
                <Bot size={12} className="text-primary-foreground" />
              </div>
            )}
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${msg.role === "user" ? "bg-primary text-primary-foreground rounded-br-md" : "bg-card text-foreground rounded-bl-md border"}`}>
              {msg.role === "assistant" ? (
                <div className="prose prose-sm max-w-none [&>p]:m-0"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
              ) : msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full bg-ocean-gradient flex items-center justify-center shrink-0">
              <Bot size={12} className="text-primary-foreground" />
            </div>
            <div className="bg-card border rounded-2xl rounded-bl-md px-4 py-3">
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
      <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} className="p-3 border-t flex gap-2 shrink-0">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Testar pergunta..." disabled={loading} className="flex-1" />
        <Button type="submit" size="icon" disabled={loading || !input.trim()} className="bg-ocean-gradient text-primary-foreground shrink-0">
          <Send size={16} />
        </Button>
      </form>
    </div>
  );
};



const Admin = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading, isAdmin } = useAuth();

  // Data
  const [reservations, setReservations] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [faqItems, setFaqItems] = useState<any[]>([]);
  const [knowledgeItems, setKnowledgeItems] = useState<any[]>([]);
  const [landingContent, setLandingContent] = useState<Record<string, any>>({});
  const [galleryItems, setGalleryItems] = useState<any[]>([]);
  const [localMediaItems, setLocalMediaItems] = useState<any[]>([]);
  const [pricingRules, setPricingRules] = useState<any[]>([]);

  // Gallery upload state
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // New FAQ form
  const [newFaqQ, setNewFaqQ] = useState("");
  const [newFaqA, setNewFaqA] = useState("");

  // FAQ edit state
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQ, setEditFaqQ] = useState("");
  const [editFaqA, setEditFaqA] = useState("");

  // New coupon form
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponDiscount, setNewCouponDiscount] = useState("10");

  // New knowledge form
  const [newKnowledgeTitle, setNewKnowledgeTitle] = useState("");
  const [newKnowledgeContent, setNewKnowledgeContent] = useState("");
  const [newKnowledgeCategory, setNewKnowledgeCategory] = useState("geral");

  // Landing page editing state
  const [heroContent, setHeroContent] = useState<any>({});
  const [aboutContent, setAboutContent] = useState<any>({});
  const [contactContent, setContactContent] = useState<any>({});
  const [sectionsVisibility, setSectionsVisibility] = useState<any>({});
  const [termsContent, setTermsContent] = useState<any>({});
  const [privacyContent, setPrivacyContent] = useState<any>({});
  const [cookiePolicyContent, setCookiePolicyContent] = useState<any>({});
  const [landingEditorTab, setLandingEditorTab] = useState("hero");
  const [savingLanding, setSavingLanding] = useState(false);

  // Apartment address
  const [addressContent, setAddressContent] = useState<any>({});
  // Cancellation policy
  const [cancellationHours, setCancellationHours] = useState("");
  const [cancellationPercent, setCancellationPercent] = useState("");
  const [savingCancellation, setSavingCancellation] = useState(false);

  // New video link form
  const [newVideoLink, setNewVideoLink] = useState("");
  const [newVideoLabel, setNewVideoLabel] = useState("");

  // Pricing form
  const [newPricingName, setNewPricingName] = useState("");
  const [newPricingBase, setNewPricingBase] = useState("350");
  const [newPricingPercent, setNewPricingPercent] = useState("15");
  const [newPricingMaxGuests, setNewPricingMaxGuests] = useState("6");
  const [newPricingMinNights, setNewPricingMinNights] = useState("2");

  // Client expanded & search
  const [expandedClient, setExpandedClient] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");

  // Reservation filters
  const [reservationDateFrom, setReservationDateFrom] = useState("");
  const [reservationDateTo, setReservationDateTo] = useState("");
  const [reservationNameFilter, setReservationNameFilter] = useState("");

  // Pricing edit state
  const [editingPricingId, setEditingPricingId] = useState<string | null>(null);
  const [editPricing, setEditPricing] = useState<any>({});

  // Admin permissions management
  const [adminPermissions, setAdminPermissions] = useState<any[]>([]);
  const [selectedPermUser, setSelectedPermUser] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [permName, setPermName] = useState("");
  const [permEmail, setPermEmail] = useState("");
  const [lookingUpUser, setLookingUpUser] = useState(false);

  // Notification settings
  const [notificationSettings, setNotificationSettings] = useState<Record<string, any>>({});

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      toast.error("Acesso restrito a administradores");
      navigate("/");
    }
  }, [user, loading, isAdmin, navigate]);

  useEffect(() => {
    if (user && isAdmin) fetchAll();
  }, [user, isAdmin]);

  useEffect(() => {
    const loadLocalMediaManifest = async () => {
      try {
        const res = await fetch("/local-media-manifest.json", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) setLocalMediaItems(data);
      } catch {
        // Manifest local é opcional
      }
    };
    loadLocalMediaManifest();
  }, []);

  const fetchAll = async () => {
    const [res, prof, pay, msg, rev, coup, faq, knowledge, landing, gallery, pricing, perms, notifications] = await Promise.all([
      supabase.from("reservations").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("payments").select("*, reservations(check_in, check_out)").order("created_at", { ascending: false }),
      supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
      supabase.from("reviews").select("*").order("created_at", { ascending: false }),
      supabase.from("coupons").select("*").order("created_at", { ascending: false }),
      supabase.from("faq_items").select("*").order("sort_order", { ascending: true }),
      supabase.from("assistant_knowledge").select("*").order("sort_order", { ascending: true }),
      supabase.from("landing_content").select("*"),
      supabase.from("gallery_items").select("*").order("sort_order", { ascending: true }),
      supabase.from("pricing_rules").select("*").order("created_at", { ascending: true }),
      supabase.from("admin_permissions").select("*"),
      supabase.from("notification_settings").select("*"),
    ]);
    // Build profiles lookup map
    const profilesList = prof.data || [];
    const profilesMap: Record<string, any> = {};
    profilesList.forEach((p: any) => { profilesMap[p.user_id] = p; });

    // Enrich reservations, payments and reviews with profile names
    const enrichedReservations = (res.data || []).map((r: any) => ({
      ...r,
      profiles: profilesMap[r.user_id] ? { full_name: profilesMap[r.user_id].full_name } : null,
    }));
    const enrichedPayments = (pay.data || []).map((p: any) => ({
      ...p,
      profiles: profilesMap[p.user_id] ? { full_name: profilesMap[p.user_id].full_name } : null,
    }));
    const enrichedReviews = (rev.data || []).map((r: any) => ({
      ...r,
      profiles: profilesMap[r.user_id] ? { full_name: profilesMap[r.user_id].full_name } : null,
    }));
    setReservations(enrichedReservations);
    setProfiles(profilesList);
    setPayments(enrichedPayments);
    setMessages(msg.data || []);
    setReviews(enrichedReviews);
    setCoupons(coup.data || []);
    setFaqItems(faq.data || []);
    setKnowledgeItems(knowledge.data || []);
    setGalleryItems(gallery.data || []);
    setPricingRules(pricing.data || []);
    setAdminPermissions(perms.data || []);
    const notifMap: Record<string, any> = {};
    (notifications as any)?.data?.forEach((n: any) => { notifMap[n.user_id] = n; });
    setNotificationSettings(notifMap);

    const contentMap: Record<string, any> = {};
    landing.data?.forEach((item: any) => { contentMap[item.section] = item.content; });
    setLandingContent(contentMap);
    setHeroContent(contentMap.hero || {});
    setAboutContent(contentMap.about || {});
    setContactContent(contentMap.contact || {});
    setTermsContent(contentMap.terms_of_use || {});
    setPrivacyContent(contentMap.privacy_policy || {});
    setCookiePolicyContent(contentMap.cookie_policy || {});
    setSectionsVisibility(contentMap.sections_visibility || {});
    setAddressContent(contentMap.apartment_address || {});
    // Load cancellation policy
    const cp = contentMap.cancellation_policy || {};
    setCancellationHours(cp.hours_before ?? "");
    setCancellationPercent(cp.penalty_percent ?? "");
  };

  const updateReservationStatus = async (id: string, status: "pending" | "confirmed" | "cancelled" | "completed") => {
    await supabase.from("reservations").update({ status }).eq("id", id);
    toast.success("Status atualizado", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });

    // Send email notification on confirm, cancel, or complete
    if (status === "confirmed" || status === "cancelled" || status === "completed") {
      const reservation = reservations.find((r: any) => r.id === id);
      if (reservation) {
        const profileName = reservation.profiles?.full_name || "Hóspede";
        supabase.functions.invoke("send-reservation-notification", {
          body: {
            reservation_id: id,
            check_in: reservation.check_in,
            check_out: reservation.check_out,
            guests: reservation.guests,
            total_price: reservation.total_price,
            cleaning_fee: reservation.cleaning_fee,
            service_fee: reservation.service_fee,
            special_requests: reservation.special_requests,
            client_email: "",
            client_name: profileName,
            type: status,
          },
        }).catch((err) => console.error("Notification error:", err));
      }
    }

    fetchAll();
  };

  const deleteReservation = async (id: string) => {
    // Delete related payments first, then the reservation
    await supabase.from("payments").delete().eq("reservation_id", id);
    const { error } = await supabase.from("reservations").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao excluir reserva: " + error.message);
      return;
    }
    toast.success("Reserva excluída", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const deleteClient = async (userId: string) => {
    try {
      // Delete related data in order: payments → reservations → reviews → profile
      const { data: userReservations } = await supabase.from("reservations").select("id").eq("user_id", userId);
      if (userReservations) {
        for (const r of userReservations) {
          await supabase.from("payments").delete().eq("reservation_id", r.id);
        }
      }
      await supabase.from("reservations").delete().eq("user_id", userId);
      await supabase.from("reviews").delete().eq("user_id", userId);
      await supabase.from("user_roles").delete().eq("user_id", userId);
      await supabase.from("notification_settings").delete().eq("user_id", userId);
      await supabase.from("admin_permissions").delete().eq("user_id", userId);
      const { error } = await supabase.from("profiles").delete().eq("user_id", userId);
      if (error) throw error;
      toast.success("Cliente excluído com sucesso", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
      fetchAll();
    } catch (err: any) {
      toast.error("Erro ao excluir cliente: " + (err.message || "Tente novamente"));
    }
  };

  const toggleReviewPublish = async (id: string, current: boolean) => {
    await supabase.from("reviews").update({ is_published: !current }).eq("id", id);
    toast.success(!current ? "Avaliação publicada" : "Avaliação ocultada", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const markMessageRead = async (id: string) => {
    await supabase.from("contact_messages").update({ is_read: true }).eq("id", id);
    fetchAll();
  };

  const addFaq = async () => {
    if (!newFaqQ || !newFaqA) return;
    await supabase.from("faq_items").insert({ question: newFaqQ, answer: newFaqA, sort_order: faqItems.length });
    setNewFaqQ(""); setNewFaqA("");
    toast.success("FAQ adicionada", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const deleteFaq = async (id: string) => {
    await supabase.from("faq_items").delete().eq("id", id);
    toast.success("FAQ removida", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const startEditFaq = (faq: any) => {
    setEditingFaqId(faq.id);
    setEditFaqQ(faq.question);
    setEditFaqA(faq.answer);
  };

  const saveEditFaq = async () => {
    if (!editingFaqId || !editFaqQ || !editFaqA) return;
    await supabase.from("faq_items").update({ question: editFaqQ, answer: editFaqA }).eq("id", editingFaqId);
    setEditingFaqId(null);
    toast.success("FAQ atualizada", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const toggleFaqActive = async (id: string, current: boolean) => {
    await supabase.from("faq_items").update({ is_active: !current }).eq("id", id);
    fetchAll();
  };

  const addCoupon = async () => {
    if (!newCouponCode) return;
    await supabase.from("coupons").insert({ code: newCouponCode.toUpperCase(), discount_percent: parseInt(newCouponDiscount) });
    setNewCouponCode(""); setNewCouponDiscount("10");
    toast.success("Cupom criado", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const toggleCoupon = async (id: string, current: boolean) => {
    await supabase.from("coupons").update({ is_active: !current }).eq("id", id);
    fetchAll();
  };

  // Knowledge handlers
  const addKnowledge = async () => {
    if (!newKnowledgeTitle || !newKnowledgeContent) return;
    await supabase.from("assistant_knowledge").insert({
      title: newKnowledgeTitle,
      content: newKnowledgeContent,
      category: newKnowledgeCategory,
      sort_order: knowledgeItems.length,
    });
    setNewKnowledgeTitle(""); setNewKnowledgeContent(""); setNewKnowledgeCategory("geral");
    toast.success("Conhecimento adicionado ao assistente", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const deleteKnowledge = async (id: string) => {
    await supabase.from("assistant_knowledge").delete().eq("id", id);
    toast.success("Item removido", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const toggleKnowledge = async (id: string, current: boolean) => {
    await supabase.from("assistant_knowledge").update({ is_active: !current }).eq("id", id);
    fetchAll();
  };

  // Landing page save
  const saveLandingSection = async (section: string, content: any, options?: { silent?: boolean }) => {
    setSavingLanding(true);
    try {
      const { data: existing } = await supabase.from("landing_content").select("id").eq("section", section).maybeSingle();
      if (existing) {
        await supabase.from("landing_content").update({ content }).eq("section", section);
      } else {
        await supabase.from("landing_content").insert({ section, content });
      }
      if (!options?.silent) {
        toast.success(`Seção "${section}" salva!`, { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
      }
    } catch {
      if (!options?.silent) {
        toast.error("Erro ao salvar", { style: { background: "hsl(0, 84%, 60%)", color: "white", border: "none" } });
      }
      throw new Error("Erro ao salvar seção");
    } finally {
      setSavingLanding(false);
    }
  };

  const saveCurrentLandingTab = async () => {
    if (landingEditorTab === "hero") {
      await saveLandingSection("hero", heroContent, { silent: true });
      await saveLandingSection("sections_visibility", sectionsVisibility, { silent: true });
      toast.success("Hero salvo com sucesso", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
      return;
    }
    if (landingEditorTab === "about") {
      await saveLandingSection("about", aboutContent, { silent: true });
      await saveLandingSection("sections_visibility", sectionsVisibility, { silent: true });
      toast.success("Seção Sobre salva com sucesso", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
      return;
    }
    if (landingEditorTab === "contact") {
      await saveLandingSection("contact", contactContent, { silent: true });
      await saveLandingSection("sections_visibility", sectionsVisibility, { silent: true });
      toast.success("Seção Contato salva com sucesso", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
      return;
    }
    if (landingEditorTab === "legal") {
      await saveLandingSection("terms_of_use", termsContent, { silent: true });
      await saveLandingSection("privacy_policy", privacyContent, { silent: true });
      await saveLandingSection("cookie_policy", cookiePolicyContent, { silent: true });
      toast.success("Termos e políticas salvos com sucesso", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
      return;
    }
    await saveLandingSection("sections_visibility", sectionsVisibility, { silent: true });
    toast.success("Visibilidade salva com sucesso", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
  };

  const saveAllLandingSections = async () => {
    setSavingLanding(true);
    try {
      const sectionsToSave = [
        { section: "hero", content: heroContent },
        { section: "about", content: aboutContent },
        { section: "contact", content: contactContent },
        { section: "terms_of_use", content: termsContent },
        { section: "privacy_policy", content: privacyContent },
        { section: "cookie_policy", content: cookiePolicyContent },
        { section: "sections_visibility", content: sectionsVisibility },
      ];
      for (const item of sectionsToSave) {
        const { data: existing } = await supabase
          .from("landing_content")
          .select("id")
          .eq("section", item.section)
          .maybeSingle();
        if (existing) {
          await supabase.from("landing_content").update({ content: item.content }).eq("section", item.section);
        } else {
          await supabase.from("landing_content").insert({ section: item.section, content: item.content });
        }
      }
      toast.success("Landing page salva por completo", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    } catch {
      toast.error("Erro ao salvar landing page", { style: { background: "hsl(0, 84%, 60%)", color: "white", border: "none" } });
    } finally {
      setSavingLanding(false);
    }
  };

  // Gallery handlers
  const getPublicUrl = (filePath: string) => {
    if (!filePath) return "";
    if (filePath.startsWith("http://") || filePath.startsWith("https://") || filePath.startsWith("/")) {
      return filePath;
    }
    const { data } = supabase.storage.from("landing-media").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingMedia(true);

    try {
      for (const file of Array.from(files)) {
        const isVideo = file.type.startsWith("video/");
        const ext = file.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("landing-media")
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        await supabase.from("gallery_items").insert({
          file_path: fileName,
          label: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
          category: "Geral",
          media_type: isVideo ? "video" : "image",
          sort_order: galleryItems.length,
        });
      }
      toast.success("Mídia enviada com sucesso!", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
      fetchAll();
    } catch (err: any) {
      toast.error("Erro ao enviar: " + err.message, { style: { background: "hsl(0, 84%, 60%)", color: "white", border: "none" } });
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  const addVideoLink = async () => {
    if (!newVideoLink) return;
    await supabase.from("gallery_items").insert({
      file_path: newVideoLink,
      label: newVideoLabel || "Vídeo",
      category: "Vídeo",
      media_type: "video",
      sort_order: galleryItems.length,
    });
    setNewVideoLink(""); setNewVideoLabel("");
    toast.success("Vídeo adicionado!", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const deleteGalleryItem = async (item: any) => {
    // Only delete from storage if it's not a URL
    if (!item.file_path.startsWith("http") && !item.file_path.startsWith("/")) {
      await supabase.storage.from("landing-media").remove([item.file_path]);
    }
    await supabase.from("gallery_items").delete().eq("id", item.id);
    toast.success("Mídia removida", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const updateGalleryItem = async (id: string, updates: any) => {
    await supabase.from("gallery_items").update(updates).eq("id", id);
    fetchAll();
  };

  // Pricing handlers
  const addPricingRule = async () => {
    if (!newPricingName) return;
    const { error } = await supabase.from("pricing_rules").insert({
      name: newPricingName,
      base_price: parseFloat(newPricingBase),
      extra_guest_percent: parseFloat(newPricingPercent),
      max_guests: parseInt(newPricingMaxGuests),
      min_nights: parseInt(newPricingMinNights),
    });
    if (error) {
      toast.error("Erro ao criar regra", { style: { background: "hsl(0, 84%, 60%)", color: "white", border: "none" } });
      return;
    }
    setNewPricingName(""); setNewPricingBase("350"); setNewPricingPercent("15"); setNewPricingMaxGuests("6"); setNewPricingMinNights("2");
    toast.success("Regra de preço criada", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const deletePricingRule = async (id: string) => {
    await supabase.from("pricing_rules").delete().eq("id", id);
    toast.success("Regra removida", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const togglePricingRule = async (id: string, current: boolean) => {
    await supabase.from("pricing_rules").update({ is_active: !current }).eq("id", id);
    fetchAll();
  };

  // Hero media upload
  const handleHeroMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const fileName = `hero-${Date.now()}.${ext}`;
    const isVideo = file.type.startsWith("video/");

    const { error } = await supabase.storage.from("landing-media").upload(fileName, file);
    if (error) {
      toast.error("Erro ao enviar: " + error.message, { style: { background: "hsl(0, 84%, 60%)", color: "white", border: "none" } });
      return;
    }
    const url = getPublicUrl(fileName);
    const nextHeroContent = { ...heroContent, hero_media_url: url, hero_media_type: isVideo ? "video" : "image" };
    setHeroContent(nextHeroContent);
    await saveLandingSection("hero", nextHeroContent, { silent: true });
    toast.success("Mídia da hero publicada com sucesso.", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    e.target.value = "";
  };

  const addLocalMediaToGallery = async (media: any) => {
    const exists = galleryItems.some((g) => g.file_path === media.file);
    if (exists) {
      toast.info("Esta mídia já está na galeria.");
      return;
    }
    await supabase.from("gallery_items").insert({
      file_path: media.file,
      label: media.label || "Mídia local",
      category: media.category || "Geral",
      media_type: media.media_type === "video" ? "video" : "image",
      sort_order: galleryItems.length,
      is_active: true,
    });
    toast.success("Mídia local adicionada à galeria.", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const setLocalMediaInHero = async (media: any) => {
    const nextHeroContent = {
      ...heroContent,
      hero_media_url: media.file,
      hero_media_type: media.media_type === "video" ? "video" : "image",
    };
    setHeroContent(nextHeroContent);
    await saveLandingSection("hero", nextHeroContent, { silent: true });
    toast.success("Mídia local aplicada na hero.", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
  };

  // Filtered clients
  const filteredProfiles = profiles.filter((p: any) => {
    if (!clientSearch.trim()) return true;
    const s = clientSearch.toLowerCase();
    return (
      (p.full_name || "").toLowerCase().includes(s) ||
      (p.phone || "").toLowerCase().includes(s) ||
      (p.whatsapp || "").toLowerCase().includes(s) ||
      (p.cpf || "").toLowerCase().includes(s) ||
      (p.nationality || "").toLowerCase().includes(s) ||
      (p.address_city || "").toLowerCase().includes(s)
    );
  });

  // Filtered reservations by date and name
  const filteredReservations = reservations.filter((r: any) => {
    if (reservationDateFrom && r.check_in < reservationDateFrom) return false;
    if (reservationDateTo && r.check_out > reservationDateTo) return false;
    if (reservationNameFilter.trim() && !(r.profiles?.full_name || "").toLowerCase().includes(reservationNameFilter.toLowerCase())) return false;
    return true;
  });

  // Admin permission tabs (flat list for permissions system)
  const ALL_ADMIN_TABS = [
    { value: "reservations", label: "Reservas" },
    { value: "clients", label: "Clientes" },
    { value: "payments", label: "Pagamentos" },
    { value: "messages", label: "Mensagens" },
    { value: "reviews", label: "Avaliações" },
    { value: "coupons", label: "Cupons" },
    { value: "faq", label: "FAQ" },
    { value: "pricing", label: "Preços" },
    { value: "cancellation", label: "Cancelamento" },
    { value: "assistant", label: "Assistente" },
    { value: "landing", label: "Landing Page" },
    { value: "media", label: "Mídia" },
    { value: "permissions", label: "Permissões" },
    { value: "availability", label: "Disponibilidade" },
    { value: "address", label: "Endereço" },
  ];

  const getUserPerms = (userId: string) =>
    adminPermissions.filter((p: any) => p.user_id === userId).map((p: any) => p.permission);

  // Filter visible tabs based on current user's permissions
  const currentUserPerms = user ? getUserPerms(user.id) : [];
  const visibleTabs = currentUserPerms.length > 0
    ? ALL_ADMIN_TABS.filter(t => currentUserPerms.includes(t.value) || t.value === "permissions")
    : ALL_ADMIN_TABS;

  // Grouped menu structure
  const tabIcons: Record<string, any> = {
    reservations: Calendar, clients: Users, payments: CreditCard, messages: MessageSquare,
    reviews: Star, coupons: Tag, faq: HelpCircle, pricing: DollarSign, cancellation: Calendar,
    assistant: Bot, landing: Palette, media: Image, permissions: Shield, availability: Calendar,
    address: MapPin,
  };

  const MENU_GROUPS = [
    {
      label: "Clientes",
      icon: Users,
      items: ["clients", "reservations", "payments", "reviews"],
    },
    {
      label: "Landing Page",
      icon: Palette,
      items: ["landing", "media"],
    },
    {
      label: "Funcionalidades",
      icon: Shield,
      items: ["permissions", "availability", "address", "faq", "assistant", "messages", "coupons", "pricing", "cancellation"],
    },
  ];

  const visibleTabValues = useMemo(() => new Set(visibleTabs.map((t) => t.value)), [visibleTabs]);

  const visibleGroups = MENU_GROUPS.map(group => ({
    ...group,
    items: group.items.filter(val => visibleTabValues.has(val)),
  })).filter(group => group.items.length > 0);

  const [activeTab, setActiveTab] = useState(visibleGroups[0]?.items[0] || "clients");
  const [openGroup, setOpenGroup] = useState<string>(visibleGroups[0]?.label || "Clientes");

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (!tabParam) return;

    const hasRequestedTab = visibleTabValues.has(tabParam);
    if (!hasRequestedTab) return;

    setActiveTab(tabParam);
    const parentGroup = visibleGroups.find((group) => group.items.includes(tabParam));
    if (parentGroup) setOpenGroup(parentGroup.label);
  }, [searchParams, visibleGroups, visibleTabValues]);

  const saveUserPermissions = async (userId: string, perms: string[]) => {
    // Delete existing
    await supabase.from("admin_permissions").delete().eq("user_id", userId);
    // Insert new
    if (perms.length > 0) {
      await supabase.from("admin_permissions").insert(perms.map(p => ({ user_id: userId, permission: p })));
    }
    toast.success("Permissões atualizadas", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  const saveNotificationSettings = async (userId: string, settings: { receive_email_notifications: boolean; receive_whatsapp_notifications: boolean; whatsapp_number: string }) => {
    const existing = notificationSettings[userId];
    if (existing) {
      await supabase.from("notification_settings").update({
        receive_email_notifications: settings.receive_email_notifications,
        receive_whatsapp_notifications: settings.receive_whatsapp_notifications,
        whatsapp_number: settings.whatsapp_number || null,
        updated_at: new Date().toISOString(),
      }).eq("user_id", userId);
    } else {
      await supabase.from("notification_settings").insert({
        user_id: userId,
        receive_email_notifications: settings.receive_email_notifications,
        receive_whatsapp_notifications: settings.receive_whatsapp_notifications,
        whatsapp_number: settings.whatsapp_number || null,
      });
    }
    toast.success("Configurações de notificação salvas", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  // Pricing edit handlers
  const startEditPricing = (rule: any) => {
    setEditingPricingId(rule.id);
    setEditPricing({ ...rule });
  };

  const saveEditPricing = async () => {
    if (!editingPricingId) return;
    const { error } = await supabase.from("pricing_rules").update({
      name: editPricing.name,
      base_price: parseFloat(editPricing.base_price),
      extra_guest_percent: parseFloat(editPricing.extra_guest_percent),
      max_guests: parseInt(editPricing.max_guests),
      min_nights: parseInt(editPricing.min_nights),
      is_default: editPricing.is_default || false,
    }).eq("id", editingPricingId);
    if (error) {
      toast.error("Erro ao salvar", { style: { background: "hsl(0, 84%, 60%)", color: "white", border: "none" } });
      return;
    }
    setEditingPricingId(null);
    toast.success("Regra atualizada", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    fetchAll();
  };

  // Stats
  const totalRevenue = payments.filter(p => p.status === "paid").reduce((s, p) => s + Number(p.amount), 0);
  const pendingReservations = reservations.filter(r => r.status === "pending").length;
  const unreadMessages = messages.filter(m => !m.is_read).length;

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800", confirmed: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800", completed: "bg-blue-100 text-blue-800",
    paid: "bg-green-100 text-green-800", failed: "bg-red-100 text-red-800",
  };
  const statusLabels: Record<string, string> = {
    pending: "Pendente", confirmed: "Confirmada", cancelled: "Cancelada",
    completed: "Concluída", paid: "Pago", failed: "Falhou", refunded: "Reembolsado",
  };

  const knowledgeCategories = [
    { value: "geral", label: "Geral" },
    { value: "apartamento", label: "Apartamento" },
    { value: "regras", label: "Regras" },
    { value: "localizacao", label: "Localização" },
    { value: "precos", label: "Preços" },
    { value: "dicas", label: "Dicas Locais" },
    { value: "reservas", label: "Reservas" },
  ];

  // Helper to compute progressive prices
  const computeGuestPrices = (base: number, percent: number, maxGuests: number) => {
    const prices = [];
    for (let g = 1; g <= maxGuests; g++) {
      const extra = g > 1 ? (g - 1) * percent : 0;
      prices.push({ guests: g, price: base * (1 + extra / 100) });
    }
    return prices;
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <button onClick={() => navigate("/")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm">
            <ArrowLeft size={16} /> Voltar ao site
          </button>
          <h1 className="font-display text-lg md:text-2xl font-bold">
            <LayoutDashboard className="inline mr-2" size={20} />
            Painel Admin
          </h1>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <Card><CardContent className="pt-4 md:pt-6"><div className="flex items-center gap-2 text-muted-foreground text-xs md:text-sm mb-1"><TrendingUp size={16} /> Receita</div><p className="text-xl md:text-2xl font-bold">R$ {totalRevenue.toFixed(2)}</p></CardContent></Card>
          <Card className={pendingReservations > 0 ? "border-yellow-400 bg-yellow-50 dark:bg-yellow-950/30" : ""}>
            <CardContent className="pt-4 md:pt-6">
              <div className={`flex items-center gap-2 text-xs md:text-sm mb-1 ${pendingReservations > 0 ? "text-yellow-700 dark:text-yellow-400 font-semibold" : "text-muted-foreground"}`}>
                <Calendar size={16} /> Pendentes
              </div>
              <p className={`text-xl md:text-2xl font-bold ${pendingReservations > 0 ? "text-yellow-700 dark:text-yellow-300" : ""}`}>
                {pendingReservations}
              </p>
              {pendingReservations > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3 border-yellow-500/40 bg-white/70 text-yellow-800 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-200 dark:hover:bg-yellow-900/30"
                  onClick={() => {
                    setActiveTab("reservations");
                    setOpenGroup("Clientes");
                  }}
                >
                  Ver reservas
                </Button>
              )}
            </CardContent>
          </Card>
          <Card><CardContent className="pt-4 md:pt-6"><div className="flex items-center gap-2 text-muted-foreground text-xs md:text-sm mb-1"><Users size={16} /> Clientes</div><p className="text-xl md:text-2xl font-bold">{profiles.length}</p></CardContent></Card>
          <Card><CardContent className="pt-4 md:pt-6"><div className="flex items-center gap-2 text-muted-foreground text-xs md:text-sm mb-1"><MessageSquare size={16} /> Mensagens</div><p className="text-xl md:text-2xl font-bold">{unreadMessages} novas</p></CardContent></Card>
        </div>

        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar Navigation */}
          <div className="w-full md:w-56 shrink-0">
            <div className="md:sticky md:top-8 space-y-1">
              {visibleGroups.map(group => {
                const GroupIcon = group.icon;
                const isOpen = openGroup === group.label;
                return (
                  <div key={group.label} className="rounded-lg border bg-card overflow-hidden">
                    <button
                      onClick={() => setOpenGroup(isOpen ? "" : group.label)}
                      className="w-full flex items-center gap-2 px-3 py-2.5 text-sm font-semibold hover:bg-muted/50 transition-colors"
                    >
                      <GroupIcon size={16} className="text-muted-foreground" />
                      {group.label}
                      <ChevronDown size={14} className={`ml-auto text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isOpen && (
                      <div className="border-t px-1 py-1">
                        {group.items.map(val => {
                          const tab = ALL_ADMIN_TABS.find(t => t.value === val);
                          const Icon = tabIcons[val] || Calendar;
                          if (!tab) return null;
                          return (
                            <button
                              key={val}
                              onClick={() => setActiveTab(val)}
                              className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors ${activeTab === val ? "bg-primary text-primary-foreground font-medium" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"}`}
                            >
                              <Icon size={14} />
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 min-w-0">
        <Tabs value={activeTab} onValueChange={setActiveTab}>

          {/* Reservations */}
          <TabsContent value="reservations">
            <Card>
              <CardHeader><CardTitle>Gestão de Reservas ({filteredReservations.length})</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row flex-wrap gap-3 mb-4 items-start sm:items-end">
                  <div className="space-y-1 w-full sm:w-auto">
                    <Label className="text-xs">Nome</Label>
                    <Input placeholder="Filtrar por nome..." value={reservationNameFilter} onChange={(e) => setReservationNameFilter(e.target.value)} className="w-full sm:w-[180px]" />
                  </div>
                  <div className="space-y-1 w-full sm:w-auto">
                    <Label className="text-xs">Check-in a partir de</Label>
                    <Input type="date" value={reservationDateFrom} onChange={(e) => setReservationDateFrom(e.target.value)} className="w-full sm:w-[160px]" />
                  </div>
                  <div className="space-y-1 w-full sm:w-auto">
                    <Label className="text-xs">Check-out até</Label>
                    <Input type="date" value={reservationDateTo} onChange={(e) => setReservationDateTo(e.target.value)} className="w-full sm:w-[160px]" />
                  </div>
                  {(reservationDateFrom || reservationDateTo || reservationNameFilter) && (
                    <Button variant="ghost" size="sm" onClick={() => { setReservationDateFrom(""); setReservationDateTo(""); setReservationNameFilter(""); }}>Limpar</Button>
                  )}
                </div>
                {filteredReservations.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">Nenhuma reserva</p>
                ) : (
                  <div className="space-y-3">
                    {filteredReservations.map((r) => (
                      <div key={r.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <p className="font-medium">{r.profiles?.full_name || "Cliente"}</p>
                            <p className="text-sm text-muted-foreground">{new Date(r.check_in).toLocaleDateString("pt-BR")} → {new Date(r.check_out).toLocaleDateString("pt-BR")} · {r.guests} hóspede(s)</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold">R$ {Number(r.total_price).toFixed(2)}</span>
                            <Badge className={statusColors[r.status] || ""}>{statusLabels[r.status]}</Badge>
                            {r.status === "pending" && !payments.some((p: any) => p.reservation_id === r.id && p.status === "paid") && (
                              <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400">💳 Aguardando Pagamento</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                          {r.status === "pending" && (
                            <>
                              <Button size="sm" onClick={() => updateReservationStatus(r.id, "confirmed")}>Confirmar</Button>
                              <Button size="sm" variant="destructive" onClick={() => updateReservationStatus(r.id, "cancelled")}>Cancelar</Button>
                            </>
                          )}
                          {r.status === "confirmed" && (
                            <>
                              <Button size="sm" onClick={() => updateReservationStatus(r.id, "completed")}>Marcar Concluída</Button>
                              <Button size="sm" variant="destructive" onClick={() => updateReservationStatus(r.id, "cancelled")}>Cancelar</Button>
                            </>
                          )}
                          {(r.status === "cancelled" || r.status === "completed") && (
                            <Button size="sm" variant="outline" onClick={() => updateReservationStatus(r.id, "pending")}>Reabrir</Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => {
                              if (confirm("Tem certeza que deseja EXCLUIR esta reserva permanentemente?")) {
                                deleteReservation(r.id);
                              }
                            }}
                          >
                            <Trash2 size={14} className="mr-1" /> Excluir
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Clients - Full details */}
          <TabsContent value="clients">
            <Card>
              <CardHeader><CardTitle>Clientes ({filteredProfiles.length})</CardTitle></CardHeader>
              <CardContent>
                <div className="relative mb-4">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome, CPF, telefone, cidade..."
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="space-y-3">
                  {filteredProfiles.map((p, idx) => (
                    <div key={p.id} className="border rounded-lg overflow-hidden">
                      <button
                        onClick={() => setExpandedClient(expandedClient === p.id ? null : p.id)}
                        className="w-full p-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
                      >
                        <div className="text-left">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[10px] font-mono">#{idx + 1}</Badge>
                            <p className="font-medium">{p.full_name || "Sem nome"}</p>
                          </div>
                          <p className="text-sm text-muted-foreground">{p.phone || p.whatsapp || "Sem telefone"}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="text-sm text-muted-foreground">{new Date(p.created_at).toLocaleDateString("pt-BR")}</p>
                          {expandedClient === p.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                      </button>
                      {expandedClient === p.id && (
                        <div className="px-4 pb-4 border-t bg-muted/10">
                          <div className="grid sm:grid-cols-2 gap-3 pt-3 text-sm">
                            <div><span className="text-muted-foreground">ID:</span> <span className="font-mono text-xs">{p.user_id}</span></div>
                            <div><span className="text-muted-foreground">CPF:</span> {p.cpf || "—"}</div>
                            <div><span className="text-muted-foreground">Nascimento:</span> {p.date_of_birth ? new Date(p.date_of_birth).toLocaleDateString("pt-BR") : "—"}</div>
                            <div><span className="text-muted-foreground">Telefone:</span> {p.phone || "—"}</div>
                            <div><span className="text-muted-foreground">WhatsApp:</span> {p.whatsapp || "—"}</div>
                            <div><span className="text-muted-foreground">Nacionalidade:</span> {p.nationality || "—"}</div>
                            <div><span className="text-muted-foreground">País:</span> {p.address_country || "—"}</div>
                            <div className="sm:col-span-2"><span className="text-muted-foreground">Endereço:</span> {[p.address_street, p.address_number, p.address_complement, p.address_city, p.address_state, p.address_zip].filter(Boolean).join(", ") || "—"}</div>
                          <div className="sm:col-span-2"><span className="text-muted-foreground">Cadastro:</span> {new Date(p.created_at).toLocaleString("pt-BR")}</div>
                          </div>
                          <div className="mt-3 pt-3 border-t flex justify-end">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => {
                                if (confirm(`Tem certeza que deseja EXCLUIR o cliente "${p.full_name || 'Sem nome'}" e todos os dados relacionados? Esta ação é irreversível.`)) {
                                  deleteClient(p.user_id);
                                }
                              }}
                            >
                              <Trash2 size={14} className="mr-1" /> Excluir Cliente
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments */}
          <TabsContent value="payments">
            <Card>
              <CardHeader><CardTitle>Pagamentos ({payments.length})</CardTitle></CardHeader>
              <CardContent>
                {payments.length === 0 ? <p className="text-muted-foreground text-center py-4">Nenhum pagamento</p> : (
                  <div className="space-y-3">
                    {payments.map((p) => (
                      <div key={p.id} className="border rounded-lg p-4 flex items-center justify-between">
                        <div><p className="font-medium">{p.profiles?.full_name || "Cliente"}</p><p className="text-sm text-muted-foreground capitalize">{p.method?.replace("_", " ")} · R$ {Number(p.amount).toFixed(2)}</p></div>
                        <Badge className={statusColors[p.status] || ""}>{statusLabels[p.status] || p.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Messages */}
          <TabsContent value="messages">
            <Card>
              <CardHeader><CardTitle>Mensagens ({messages.length})</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {messages.map((m) => (
                    <div key={m.id} className={`border rounded-lg p-4 ${!m.is_read ? "border-primary/50 bg-primary/5" : ""}`}>
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium">{m.name} · {m.email}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleDateString("pt-BR")}</span>
                          {!m.is_read && <Button size="sm" variant="outline" onClick={() => markMessageRead(m.id)}>Marcar lida</Button>}
                        </div>
                      </div>
                      <p className="text-sm">{m.message}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reviews */}
          <TabsContent value="reviews">
            <Card>
              <CardHeader><CardTitle>Avaliações ({reviews.length})</CardTitle></CardHeader>
              <CardContent>
                {reviews.length === 0 ? <p className="text-muted-foreground text-center py-4">Nenhuma avaliação</p> : (
                  <div className="space-y-3">
                    {reviews.map((r) => (
                      <div key={r.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div><p className="font-medium">{r.profiles?.full_name || "Anônimo"}</p><p className="text-sm">{"⭐".repeat(r.rating)} · {r.comment}</p></div>
                          <Button size="sm" variant="outline" onClick={() => toggleReviewPublish(r.id, r.is_published)}>{r.is_published ? "Ocultar" : "Publicar"}</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Coupons */}
          <TabsContent value="coupons">
            <Card>
              <CardHeader><CardTitle>Cupons de Desconto</CardTitle></CardHeader>
              <CardContent>
                <div className="flex gap-2 mb-6">
                  <Input placeholder="Código" value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value)} className="max-w-[200px]" />
                  <Input placeholder="% desconto" type="number" value={newCouponDiscount} onChange={(e) => setNewCouponDiscount(e.target.value)} className="max-w-[100px]" />
                  <Button onClick={addCoupon}>Criar Cupom</Button>
                </div>
                <div className="space-y-3">
                  {coupons.map((c) => (
                    <div key={c.id} className="border rounded-lg p-4 flex items-center justify-between">
                      <div><p className="font-mono font-bold">{c.code}</p><p className="text-sm text-muted-foreground">{c.discount_percent}% desconto · Usado {c.used_count}x</p></div>
                      <Button size="sm" variant="outline" onClick={() => toggleCoupon(c.id, c.is_active)}>{c.is_active ? "Desativar" : "Ativar"}</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* FAQ - Full CRUD with edit */}
          <TabsContent value="faq">
            <Card>
              <CardHeader><CardTitle>Gerenciar FAQ ({faqItems.length})</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-4 mb-6 p-4 border rounded-lg bg-muted/30">
                  <div className="space-y-2"><Label>Pergunta</Label><Input value={newFaqQ} onChange={(e) => setNewFaqQ(e.target.value)} placeholder="Nova pergunta..." /></div>
                  <div className="space-y-2"><Label>Resposta</Label><Textarea value={newFaqA} onChange={(e) => setNewFaqA(e.target.value)} placeholder="Resposta..." rows={3} /></div>
                  <Button onClick={addFaq}><Plus size={14} className="mr-1" /> Adicionar FAQ</Button>
                </div>
                <div className="space-y-3">
                  {faqItems.map((f) => (
                    <div key={f.id} className={`border rounded-lg p-4 ${!f.is_active ? "opacity-50" : ""}`}>
                      {editingFaqId === f.id ? (
                        <div className="space-y-3">
                          <Input value={editFaqQ} onChange={(e) => setEditFaqQ(e.target.value)} />
                          <Textarea value={editFaqA} onChange={(e) => setEditFaqA(e.target.value)} rows={3} />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={saveEditFaq}>Salvar</Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingFaqId(null)}>Cancelar</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <p className="font-medium">{f.question}</p>
                            <p className="text-sm text-muted-foreground mt-1">{f.answer}</p>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <Button size="sm" variant="outline" onClick={() => startEditFaq(f)} title="Editar">
                              <Pencil size={14} />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => toggleFaqActive(f.id, f.is_active)}>
                              {f.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => deleteFaq(f.id)}>
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pricing */}
          <TabsContent value="pricing">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign size={20} /> Regras de Preço por Hóspede
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-6">
                  Defina o preço base por diária e o percentual progressivo de acréscimo por hóspede adicional.
                </p>

                <div className="space-y-4 mb-8 p-4 border rounded-lg bg-muted/30">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nome da regra</Label>
                      <Input value={newPricingName} onChange={(e) => setNewPricingName(e.target.value)} placeholder="Ex: Alta Temporada" />
                    </div>
                    <div className="space-y-2">
                      <Label>Preço base (R$/noite)</Label>
                      <Input type="number" value={newPricingBase} onChange={(e) => setNewPricingBase(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>% por hóspede extra</Label>
                      <Input type="number" value={newPricingPercent} onChange={(e) => setNewPricingPercent(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Máx. hóspedes</Label>
                      <Input type="number" value={newPricingMaxGuests} onChange={(e) => setNewPricingMaxGuests(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Mín. noites</Label>
                      <Input type="number" value={newPricingMinNights} onChange={(e) => setNewPricingMinNights(e.target.value)} />
                    </div>
                  </div>
                  <Button onClick={addPricingRule}><Plus size={14} className="mr-1" /> Criar Regra de Preço</Button>
                </div>

                <div className="space-y-4">
                  {pricingRules.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">Nenhuma regra de preço cadastrada.</p>
                  ) : (
                    pricingRules.map((rule) => {
                      const isEditing = editingPricingId === rule.id;
                      const data = isEditing ? editPricing : rule;
                      const prices = computeGuestPrices(Number(data.base_price), Number(data.extra_guest_percent), data.max_guests);
                      return (
                        <div key={rule.id} className={`border rounded-lg p-4 ${!rule.is_active ? "opacity-50" : ""}`}>
                          {isEditing ? (
                            <div className="space-y-4">
                              <div className="grid sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label>Nome da regra</Label>
                                  <Input value={editPricing.name} onChange={(e) => setEditPricing({ ...editPricing, name: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                  <Label>Preço base (R$/noite)</Label>
                                  <Input type="number" value={editPricing.base_price} onChange={(e) => setEditPricing({ ...editPricing, base_price: e.target.value })} />
                                </div>
                              </div>
                              <div className="grid sm:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                  <Label>% por hóspede extra</Label>
                                  <Input type="number" value={editPricing.extra_guest_percent} onChange={(e) => setEditPricing({ ...editPricing, extra_guest_percent: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                  <Label>Máx. hóspedes</Label>
                                  <Input type="number" value={editPricing.max_guests} onChange={(e) => setEditPricing({ ...editPricing, max_guests: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                  <Label>Mín. noites</Label>
                                  <Input type="number" value={editPricing.min_nights} onChange={(e) => setEditPricing({ ...editPricing, min_nights: e.target.value })} />
                                </div>
                              </div>
                              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                {prices.map((p) => (
                                  <div key={p.guests} className="bg-muted/50 rounded-lg p-2 text-center">
                                    <p className="text-xs text-muted-foreground">{p.guests} hósp.</p>
                                    <p className="font-bold text-sm">R$ {p.price.toFixed(0)}</p>
                                  </div>
                                ))}
                              </div>
                              <div className="flex gap-2">
                                <Button size="sm" onClick={saveEditPricing}>Salvar</Button>
                                <Button size="sm" variant="outline" onClick={() => setEditingPricingId(null)}>Cancelar</Button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center justify-between mb-3">
                                <div>
                                  <p className="font-medium">{rule.name || "Sem nome"} {rule.is_default && <Badge variant="outline" className="ml-2 text-xs">Padrão</Badge>}</p>
                                  <p className="text-sm text-muted-foreground">
                                    Base: R$ {Number(rule.base_price).toFixed(2)} · +{Number(rule.extra_guest_percent)}%/hóspede · Mín {rule.min_nights} noites
                                  </p>
                                </div>
                                <div className="flex gap-1">
                                  <Button size="sm" variant="outline" onClick={() => startEditPricing(rule)}>
                                    <Pencil size={14} />
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => togglePricingRule(rule.id, rule.is_active)}>
                                    {rule.is_active ? "Desativar" : "Ativar"}
                                  </Button>
                                  <Button size="sm" variant="destructive" onClick={() => deletePricingRule(rule.id)}>
                                    <Trash2 size={14} />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                {prices.map((p) => (
                                  <div key={p.guests} className="bg-muted/50 rounded-lg p-2 text-center">
                                    <p className="text-xs text-muted-foreground">{p.guests} hósp.</p>
                                    <p className="font-bold text-sm">R$ {p.price.toFixed(0)}</p>
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cancellation Policy */}
          <TabsContent value="cancellation">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar size={20} /> Política de Cancelamento
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-6">
                  Configure a penalidade por cancelamento de reserva. Se os campos estiverem vazios, o cliente poderá cancelar sem multa.
                </p>
                <div className="grid sm:grid-cols-2 gap-4 mb-6">
                  <div className="space-y-2">
                    <Label>Horas antes do check-in para cobrança de multa</Label>
                    <Input
                      type="number"
                      value={cancellationHours}
                      onChange={(e) => setCancellationHours(e.target.value)}
                      placeholder="Ex: 24 (deixe vazio para sem multa)"
                      min="0"
                    />
                    <p className="text-xs text-muted-foreground">Se o cliente cancelar com menos horas que o configurado antes do check-in, será cobrada a multa.</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Percentual de multa (%)</Label>
                    <Input
                      type="number"
                      value={cancellationPercent}
                      onChange={(e) => setCancellationPercent(e.target.value)}
                      placeholder="Ex: 10 (deixe vazio para sem multa)"
                      min="0"
                      max="100"
                    />
                    <p className="text-xs text-muted-foreground">Percentual do valor total da reserva cobrado como multa.</p>
                  </div>
                </div>

                {cancellationHours && cancellationPercent && (
                  <div className="p-4 bg-muted/30 rounded-lg mb-6">
                    <p className="text-sm font-medium">📋 Regra atual:</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Cancelamentos feitos com menos de <strong>{cancellationHours}h</strong> antes do check-in terão multa de <strong>{cancellationPercent}%</strong> do valor da reserva.
                    </p>
                  </div>
                )}

                {!cancellationHours && !cancellationPercent && (
                  <div className="p-4 bg-muted/30 rounded-lg mb-6">
                    <p className="text-sm text-muted-foreground">ℹ️ Nenhuma política configurada — clientes podem cancelar sem multa.</p>
                  </div>
                )}

                <Button
                  disabled={savingCancellation}
                  onClick={async () => {
                    setSavingCancellation(true);
                    const content = {
                      hours_before: cancellationHours ? parseInt(cancellationHours) : null,
                      penalty_percent: cancellationPercent ? parseInt(cancellationPercent) : null,
                    };
                    await saveLandingSection("cancellation_policy", content);
                    setSavingCancellation(false);
                  }}
                >
                  <Save size={14} className="mr-1" /> {savingCancellation ? "Salvando..." : "Salvar Política"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Address */}
          <TabsContent value="address">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin size={20} /> Endereço do Apartamento
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-4 mb-6">
                  <div className="space-y-2">
                    <Label>Rua / Avenida</Label>
                    <Input value={addressContent.street || ""} onChange={(e) => setAddressContent({ ...addressContent, street: e.target.value })} placeholder="Ex: Avenida Prado Júnior" />
                  </div>
                  <div className="space-y-2">
                    <Label>Número</Label>
                    <Input value={addressContent.number || ""} onChange={(e) => setAddressContent({ ...addressContent, number: e.target.value })} placeholder="Ex: 120" />
                  </div>
                  <div className="space-y-2">
                    <Label>Bairro</Label>
                    <Input value={addressContent.neighborhood || ""} onChange={(e) => setAddressContent({ ...addressContent, neighborhood: e.target.value })} placeholder="Ex: Copacabana" />
                  </div>
                  <div className="space-y-2">
                    <Label>Cidade</Label>
                    <Input value={addressContent.city || ""} onChange={(e) => setAddressContent({ ...addressContent, city: e.target.value })} placeholder="Ex: Rio de Janeiro" />
                  </div>
                  <div className="space-y-2">
                    <Label>Estado</Label>
                    <Input value={addressContent.state || ""} onChange={(e) => setAddressContent({ ...addressContent, state: e.target.value })} placeholder="Ex: RJ" />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Endereço completo (exibido no site)</Label>
                    <Input value={addressContent.full_address || ""} onChange={(e) => setAddressContent({ ...addressContent, full_address: e.target.value })} placeholder="Ex: Avenida Prado Júnior, 120 - Copacabana, Rio de Janeiro - RJ" />
                  </div>
                </div>
                <Button onClick={() => saveLandingSection("apartment_address", addressContent)} disabled={savingLanding}>
                  <Save size={14} className="mr-1" /> Salvar Endereço
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Assistant Knowledge */}
          <TabsContent value="assistant">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Knowledge Management */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot size={20} /> Base de Conhecimento
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-6">
                    Adicione informações que o assistente virtual usará para responder aos hóspedes.
                  </p>

                  <div className="space-y-4 mb-8 p-4 border rounded-lg bg-muted/30">
                    <div className="grid gap-4">
                      <div className="space-y-2">
                        <Label>Título</Label>
                        <Input value={newKnowledgeTitle} onChange={(e) => setNewKnowledgeTitle(e.target.value)} placeholder="Ex: Horários de check-in" />
                      </div>
                      <div className="space-y-2">
                        <Label>Categoria</Label>
                        <Select value={newKnowledgeCategory} onValueChange={setNewKnowledgeCategory}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {knowledgeCategories.map((c) => (
                              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Conteúdo</Label>
                      <Textarea
                        value={newKnowledgeContent}
                        onChange={(e) => setNewKnowledgeContent(e.target.value)}
                        placeholder="Descreva em detalhes a informação que o assistente deve saber..."
                        rows={3}
                      />
                    </div>
                    <Button onClick={addKnowledge}><Plus size={14} className="mr-1" /> Adicionar</Button>
                  </div>

                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                    {knowledgeItems.length === 0 ? (
                      <p className="text-muted-foreground text-center py-4">Nenhum conhecimento cadastrado.</p>
                    ) : (
                      knowledgeItems.map((k) => (
                        <div key={k.id} className={`border rounded-lg p-3 ${!k.is_active ? "opacity-50" : ""}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-medium text-sm truncate">{k.title}</p>
                                <Badge variant="outline" className="text-xs shrink-0">{knowledgeCategories.find(c => c.value === k.category)?.label || k.category}</Badge>
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">{k.content}</p>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <Button size="sm" variant="outline" onClick={() => toggleKnowledge(k.id, k.is_active)}>
                                {k.is_active ? <EyeOff size={12} /> : <Eye size={12} />}
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => deleteKnowledge(k.id)}>
                                <Trash2 size={12} />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Assistant Preview */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare size={20} /> Preview do Assistente
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <AdminAssistantPreview />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Landing Page Editor */}
          <TabsContent value="landing">
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Palette size={20} /> Landing Page
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Edite conteúdo por seção com fluxo único de publicação.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={saveCurrentLandingTab} disabled={savingLanding}>
                      <Save size={14} className="mr-1" /> Salvar Seção Atual
                    </Button>
                    <Button onClick={saveAllLandingSections} disabled={savingLanding}>
                      <Save size={14} className="mr-1" /> Salvar Tudo
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 mb-6 sm:grid-cols-3">
                  <div className="rounded-xl border bg-muted/30 p-4">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Seções editáveis</p>
                    <p className="text-2xl font-bold mt-1">4</p>
                  </div>
                  <div className="rounded-xl border bg-muted/30 p-4">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Seções visíveis</p>
                    <p className="text-2xl font-bold mt-1">
                      {[
                        "hero",
                        "about",
                        "contact",
                        "copacabana",
                        "things_to_do",
                        "local_guide",
                        "testimonials",
                        "faq",
                      ].filter((key) => sectionsVisibility[key] !== false).length}
                    </p>
                  </div>
                  <div className="rounded-xl border bg-muted/30 p-4">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Status de edição</p>
                    <p className="text-sm font-medium mt-2">{savingLanding ? "Salvando alterações..." : "Pronto para publicar"}</p>
                  </div>
                </div>

                <Tabs value={landingEditorTab} onValueChange={setLandingEditorTab}>
                  <TabsList className="grid grid-cols-2 md:grid-cols-5 w-full">
                    <TabsTrigger value="hero">Hero</TabsTrigger>
                    <TabsTrigger value="about">Sobre</TabsTrigger>
                    <TabsTrigger value="contact">Contato</TabsTrigger>
                    <TabsTrigger value="legal">Termos & Políticas</TabsTrigger>
                    <TabsTrigger value="visibility">Visibilidade</TabsTrigger>
                  </TabsList>

                  <TabsContent value="hero" className="mt-4">
                    <div className="space-y-4 rounded-xl border p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">Banner principal</h3>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={sectionsVisibility.hero !== false}
                            onCheckedChange={(checked) => setSectionsVisibility({ ...sectionsVisibility, hero: checked })}
                          />
                          <span className="text-sm text-muted-foreground">{sectionsVisibility.hero !== false ? "Visível" : "Oculta"}</span>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Título Linha 1</Label>
                          <Input value={heroContent.title_line1 || ""} onChange={(e) => setHeroContent({ ...heroContent, title_line1: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label>Título Linha 2 (destaque)</Label>
                          <Input value={heroContent.title_line2 || ""} onChange={(e) => setHeroContent({ ...heroContent, title_line2: e.target.value })} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Subtítulo</Label>
                        <Textarea value={heroContent.subtitle || ""} onChange={(e) => setHeroContent({ ...heroContent, subtitle: e.target.value })} rows={2} />
                      </div>

                      <div className="grid sm:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Nota (ex: 4.97)</Label>
                          <Input value={heroContent.rating || ""} onChange={(e) => setHeroContent({ ...heroContent, rating: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label>Nº Avaliações</Label>
                          <Input value={heroContent.reviews_count || ""} onChange={(e) => setHeroContent({ ...heroContent, reviews_count: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label>Badge (localização)</Label>
                          <Input value={heroContent.badge_text || ""} onChange={(e) => setHeroContent({ ...heroContent, badge_text: e.target.value })} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Informações rápidas (separadas por vírgula)</Label>
                        <Input
                          value={(heroContent.quick_info || []).join(", ")}
                          onChange={(e) => setHeroContent({ ...heroContent, quick_info: e.target.value.split(", ") })}
                          placeholder="🛏 2 Quartos, 🚿 2 Banheiros, 👥 Até 6 hóspedes"
                        />
                      </div>

                      <div className="border-t pt-4 mt-2 space-y-4">
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Upload de foto/vídeo</Label>
                            <label className="flex items-center gap-2 border rounded-lg px-3 py-2 cursor-pointer hover:bg-muted/30 transition-colors">
                              <Upload size={16} className="text-muted-foreground" />
                              <span className="text-sm">Escolher arquivo</span>
                              <input type="file" accept="image/*,video/*" className="hidden" onChange={handleHeroMediaUpload} />
                            </label>
                          </div>
                          <div className="space-y-2">
                            <Label>Ou link do YouTube</Label>
                            <Input
                              value={heroContent.hero_media_url || ""}
                              onChange={(e) => {
                                const url = e.target.value;
                                const isYT = url.includes("youtube.com") || url.includes("youtu.be");
                                setHeroContent({ ...heroContent, hero_media_url: url, hero_media_type: isYT ? "video" : "image" });
                              }}
                              onBlur={async (e) => {
                                const url = e.target.value;
                                const isYT = url.includes("youtube.com") || url.includes("youtu.be");
                                const nextHeroContent = { ...heroContent, hero_media_url: url, hero_media_type: isYT ? "video" : "image" };
                                setHeroContent(nextHeroContent);
                                await saveLandingSection("hero", nextHeroContent, { silent: true });
                                toast.success("Link da hero atualizado.");
                              }}
                              placeholder="https://youtube.com/watch?v=..."
                            />
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Tipo de mídia</Label>
                            <Select
                              value={heroContent.hero_media_type || "image"}
                              onValueChange={(v) => setHeroContent({ ...heroContent, hero_media_type: v })}
                            >
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="image">Imagem</SelectItem>
                                <SelectItem value="video">Vídeo</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          {heroContent.hero_media_type !== "video" && (
                            <div className="space-y-2">
                              <Label>Posição da imagem</Label>
                              <Select
                                value={heroContent.hero_image_position || "center"}
                                onValueChange={(v) => setHeroContent({ ...heroContent, hero_image_position: v })}
                              >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="top">Topo</SelectItem>
                                  <SelectItem value="center">Centro</SelectItem>
                                  <SelectItem value="bottom">Base</SelectItem>
                                  <SelectItem value="left">Esquerda</SelectItem>
                                  <SelectItem value="right">Direita</SelectItem>
                                  <SelectItem value="top left">Topo Esquerda</SelectItem>
                                  <SelectItem value="top right">Topo Direita</SelectItem>
                                  <SelectItem value="bottom left">Base Esquerda</SelectItem>
                                  <SelectItem value="bottom right">Base Direita</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="about" className="mt-4">
                    <div className="space-y-4 rounded-xl border p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">Seção Sobre o apartamento</h3>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={sectionsVisibility.about !== false}
                            onCheckedChange={(checked) => setSectionsVisibility({ ...sectionsVisibility, about: checked })}
                          />
                          <span className="text-sm text-muted-foreground">{sectionsVisibility.about !== false ? "Visível" : "Oculta"}</span>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Label da seção</Label>
                          <Input value={aboutContent.section_label || ""} onChange={(e) => setAboutContent({ ...aboutContent, section_label: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label>Título</Label>
                          <Input value={aboutContent.title || ""} onChange={(e) => setAboutContent({ ...aboutContent, title: e.target.value })} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Parágrafo 1</Label>
                        <Textarea value={aboutContent.paragraph1 || ""} onChange={(e) => setAboutContent({ ...aboutContent, paragraph1: e.target.value })} rows={4} />
                      </div>

                      <div className="space-y-2">
                        <Label>Parágrafo 2</Label>
                        <Textarea value={aboutContent.paragraph2 || ""} onChange={(e) => setAboutContent({ ...aboutContent, paragraph2: e.target.value })} rows={4} />
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="contact" className="mt-4">
                    <div className="space-y-4 rounded-xl border p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">Seção de contato</h3>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={sectionsVisibility.contact !== false}
                            onCheckedChange={(checked) => setSectionsVisibility({ ...sectionsVisibility, contact: checked })}
                          />
                          <span className="text-sm text-muted-foreground">{sectionsVisibility.contact !== false ? "Visível" : "Oculta"}</span>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Label da seção</Label>
                          <Input value={contactContent.section_label || ""} onChange={(e) => setContactContent({ ...contactContent, section_label: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label>Título</Label>
                          <Input value={contactContent.title || ""} onChange={(e) => setContactContent({ ...contactContent, title: e.target.value })} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Subtítulo</Label>
                        <Input value={contactContent.subtitle || ""} onChange={(e) => setContactContent({ ...contactContent, subtitle: e.target.value })} />
                      </div>

                      <div className="grid sm:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>WhatsApp</Label>
                          <Input value={contactContent.whatsapp || ""} onChange={(e) => setContactContent({ ...contactContent, whatsapp: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label>Instagram</Label>
                          <Input value={contactContent.instagram || ""} onChange={(e) => setContactContent({ ...contactContent, instagram: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label>Email</Label>
                          <Input value={contactContent.email || ""} onChange={(e) => setContactContent({ ...contactContent, email: e.target.value })} />
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="visibility" className="mt-4">
                    <div className="space-y-4 rounded-xl border p-4">
                      <h3 className="font-semibold">Controle de visibilidade das seções</h3>
                      <p className="text-sm text-muted-foreground">Ative ou desative blocos da home sem alterar o conteúdo.</p>
                      <div className="grid md:grid-cols-2 gap-3">
                        {[
                          { key: "hero", label: "Hero" },
                          { key: "about", label: "Sobre o apartamento" },
                          { key: "contact", label: "Contato" },
                          { key: "copacabana", label: "Copacabana Info" },
                          { key: "things_to_do", label: "O que fazer" },
                          { key: "local_guide", label: "Guia local" },
                          { key: "testimonials", label: "Depoimentos" },
                          { key: "faq", label: "FAQ" },
                        ].map((section) => (
                          <div key={section.key} className="flex items-center justify-between rounded-lg border p-3">
                            <span className="text-sm font-medium">{section.label}</span>
                            <Switch
                              checked={sectionsVisibility[section.key] !== false}
                              onCheckedChange={(checked) =>
                                setSectionsVisibility({ ...sectionsVisibility, [section.key]: checked })
                              }
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="legal" className="mt-4">
                    <div className="space-y-4 rounded-xl border p-4">
                      <h3 className="font-semibold">Termos, privacidade e cookies</h3>
                      <p className="text-sm text-muted-foreground">
                        Este conteúdo aparece nas páginas legais e nos links do cadastro/footer.
                        Você pode usar Markdown para títulos e listas.
                      </p>

                      <div className="space-y-2">
                        <Label>Termos de Uso</Label>
                        <Textarea
                          value={termsContent.body || ""}
                          onChange={(e) => setTermsContent({ ...termsContent, body: e.target.value })}
                          rows={8}
                          placeholder="# Termos de Uso"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Política de Privacidade</Label>
                        <Textarea
                          value={privacyContent.body || ""}
                          onChange={(e) => setPrivacyContent({ ...privacyContent, body: e.target.value })}
                          rows={8}
                          placeholder="# Política de Privacidade"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Política de Cookies</Label>
                        <Textarea
                          value={cookiePolicyContent.body || ""}
                          onChange={(e) => setCookiePolicyContent({ ...cookiePolicyContent, body: e.target.value })}
                          rows={8}
                          placeholder="# Política de Cookies"
                        />
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Media / Gallery Management */}
          <TabsContent value="media">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Image size={20} /> Gerenciar Fotos e Vídeos da Galeria
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Faça upload de fotos e vídeos ou adicione links do YouTube.
                </p>

                {/* Upload area */}
                <label className={`flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl p-8 mb-4 cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-all ${uploadingMedia ? "opacity-50 pointer-events-none" : ""}`}>
                  <Upload size={32} className="text-muted-foreground mb-2" />
                  <span className="text-sm font-medium text-foreground">{uploadingMedia ? "Enviando..." : "Clique ou arraste arquivos aqui"}</span>
                  <span className="text-xs text-muted-foreground mt-1">JPG, PNG, WEBP, MP4, WEBM (máx. 20MB)</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                    className="hidden"
                    onChange={handleMediaUpload}
                    disabled={uploadingMedia}
                  />
                </label>

                {/* YouTube link */}
                <div className="flex gap-2 mb-6">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Link size={14} />
                  </div>
                  <Input placeholder="Link do YouTube" value={newVideoLink} onChange={(e) => setNewVideoLink(e.target.value)} className="flex-1" />
                  <Input placeholder="Legenda" value={newVideoLabel} onChange={(e) => setNewVideoLabel(e.target.value)} className="max-w-[150px]" />
                  <Button onClick={addVideoLink} disabled={!newVideoLink}>
                    <Film size={14} className="mr-1" /> Adicionar
                  </Button>
                </div>

                {localMediaItems.length > 0 && (
                  <div className="mb-6 space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
                    <div>
                      <h3 className="font-semibold text-sm">Mídias locais detectadas</h3>
                      <p className="text-xs text-muted-foreground">
                        Arquivos em `public/local-media`. Você pode enviar para a galeria ou aplicar direto na hero.
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {localMediaItems.map((media: any) => (
                        <div key={media.file} className="rounded-lg border bg-card p-2">
                          {media.media_type === "video" ? (
                            <video src={media.file} className="aspect-video w-full rounded-md object-cover bg-muted" muted playsInline />
                          ) : (
                            <img src={media.file} alt={media.label} className="aspect-video w-full rounded-md object-cover bg-muted" loading="lazy" />
                          )}
                          <div className="mt-2 space-y-2">
                            <p className="text-xs font-medium truncate" title={media.label}>{media.label}</p>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" className="flex-1" onClick={() => setLocalMediaInHero(media)}>
                                Hero
                              </Button>
                              <Button size="sm" className="flex-1" onClick={() => addLocalMediaToGallery(media)}>
                                Galeria
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gallery items grid */}
                {galleryItems.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Nenhuma mídia adicionada.</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {galleryItems.map((item) => {
                      const isYouTube = item.media_type === "video" && (item.file_path.includes("youtube.com") || item.file_path.includes("youtu.be"));
                      const ytMatch = item.file_path.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([a-zA-Z0-9_-]{11})/);
                      const ytId = ytMatch ? ytMatch[1] : null;

                      return (
                        <div key={item.id} className={`relative group border rounded-xl overflow-hidden ${!item.is_active ? "opacity-40" : ""}`}>
                          {isYouTube && ytId ? (
                            <img src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`} alt={item.label} className="aspect-square object-cover w-full" />
                          ) : item.media_type === "video" ? (
                            <div className="aspect-square bg-muted flex items-center justify-center">
                              <Film size={32} className="text-muted-foreground" />
                              <video src={getPublicUrl(item.file_path)} className="absolute inset-0 w-full h-full object-cover" muted />
                            </div>
                          ) : (
                            <img src={getPublicUrl(item.file_path)} alt={item.label} className="aspect-square object-cover w-full" loading="lazy" />
                          )}

                          {/* Overlay controls */}
                          <div className="absolute inset-0 bg-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => updateGalleryItem(item.id, { is_active: !item.is_active })}
                                className="w-7 h-7 rounded bg-card/80 flex items-center justify-center text-foreground hover:bg-card"
                                title={item.is_active ? "Ocultar" : "Mostrar"}
                              >
                                {item.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                              </button>
                              <button
                                onClick={() => deleteGalleryItem(item)}
                                className="w-7 h-7 rounded bg-destructive/80 flex items-center justify-center text-primary-foreground hover:bg-destructive"
                                title="Excluir"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <div className="space-y-1">
                              <input
                                value={item.label}
                                onChange={(e) => {
                                  const updated = galleryItems.map(g => g.id === item.id ? { ...g, label: e.target.value } : g);
                                  setGalleryItems(updated);
                                }}
                                onBlur={() => updateGalleryItem(item.id, { label: item.label })}
                                className="w-full bg-card/80 rounded px-2 py-1 text-xs text-foreground"
                                placeholder="Legenda..."
                              />
                              <input
                                value={item.category}
                                onChange={(e) => {
                                  const updated = galleryItems.map(g => g.id === item.id ? { ...g, category: e.target.value } : g);
                                  setGalleryItems(updated);
                                }}
                                onBlur={() => updateGalleryItem(item.id, { category: item.category })}
                                className="w-full bg-card/80 rounded px-2 py-1 text-xs text-foreground"
                                placeholder="Categoria..."
                              />
                            </div>
                          </div>

                          {/* Badge */}
                          <div className="absolute top-2 left-2">
                            <Badge variant="outline" className="text-[10px] bg-card/80">
                              {item.media_type === "video" ? <Film size={10} className="mr-1" /> : <Image size={10} className="mr-1" />}
                              {item.category}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Permissions Management */}
          <TabsContent value="permissions">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield size={20} /> Gerenciar Perfis e Permissões
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-6">
                  Crie perfis de administrador e defina quais áreas cada um pode acessar.
                </p>

                <div className="space-y-4 mb-8 p-4 border rounded-lg bg-muted/30">
                  <h3 className="font-semibold text-sm flex items-center gap-2"><Plus size={14} /> Adicionar / Editar Perfil</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nome *</Label>
                      <Input
                        value={permName}
                        onChange={(e) => setPermName(e.target.value)}
                        placeholder="Nome do administrador"
                        disabled={!!selectedPermUser}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        value={permEmail}
                        onChange={(e) => setPermEmail(e.target.value)}
                        placeholder="email@exemplo.com"
                        disabled={!!selectedPermUser}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Áreas permitidas</Label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {ALL_ADMIN_TABS.map((tab) => (
                        <label key={tab.value} className={`flex items-center gap-2 text-sm cursor-pointer border rounded-lg p-2 hover:bg-muted/30 transition-colors ${(!selectedPermUser && !permEmail) ? "opacity-50 pointer-events-none" : ""}`}>
                          <input
                            type="checkbox"
                            checked={selectedPerms.includes(tab.value)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedPerms([...selectedPerms, tab.value]);
                              } else {
                                setSelectedPerms(selectedPerms.filter(p => p !== tab.value));
                              }
                            }}
                            className="rounded"
                          />
                          {tab.label}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      disabled={lookingUpUser || selectedPerms.length === 0 || (!selectedPermUser && (!permName.trim() || !permEmail.trim()))}
                      onClick={async () => {
                        if (selectedPermUser) {
                          // Editing existing
                          await saveUserPermissions(selectedPermUser, selectedPerms);
                          setSelectedPermUser("");
                          setPermName("");
                          setPermEmail("");
                          setSelectedPerms([]);
                        } else {
                          // New: lookup user by email
                          setLookingUpUser(true);
                          try {
                            const { data, error } = await supabase.functions.invoke("lookup-user-by-email", {
                              body: { email: permEmail.trim() },
                            });
                            if (error) {
                              const backendError = (data as any)?.error;
                              throw new Error(backendError || error.message || "Falha ao buscar usuário");
                            }
                            if (!data.found) {
                              toast.error("Nenhum usuário encontrado com este email. O usuário precisa estar cadastrado no sistema.", { style: { background: "hsl(0, 84%, 60%)", color: "white", border: "none" } });
                              return;
                            }
                            await saveUserPermissions(data.user_id, selectedPerms);
                            setPermName("");
                            setPermEmail("");
                            setSelectedPerms([]);
                          } catch (err: any) {
                            toast.error("Erro ao buscar usuário: " + (err.message || "Tente novamente"));
                          } finally {
                            setLookingUpUser(false);
                          }
                        }
                      }}
                    >
                      <Save size={14} className="mr-1" /> {lookingUpUser ? "Buscando..." : "Salvar Permissões"}
                    </Button>
                    <Button variant="outline" onClick={() => { setSelectedPerms(ALL_ADMIN_TABS.map(t => t.value)); }} disabled={!selectedPermUser && !permEmail.trim()}>
                      Selecionar Todas
                    </Button>
                    <Button variant="ghost" onClick={() => { setSelectedPerms([]); }} disabled={!selectedPermUser && !permEmail.trim()}>
                      Desmarcar Todas
                    </Button>
                    {selectedPermUser && (
                      <Button variant="ghost" onClick={() => { setSelectedPermUser(""); setPermName(""); setPermEmail(""); setSelectedPerms([]); }}>
                        Cancelar Edição
                      </Button>
                    )}
                  </div>
                </div>

                {/* List users with permissions */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Perfis Cadastrados</h3>
                  {profiles.filter(p => getUserPerms(p.user_id).length > 0).length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">Nenhum perfil com permissões configuradas.</p>
                  ) : (
                    profiles.filter(p => getUserPerms(p.user_id).length > 0).map((p) => (
                      <div key={p.user_id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{p.full_name || "Sem nome"}</p>
                            <div className="flex flex-wrap gap-1 mt-2">
                              {getUserPerms(p.user_id).map((perm: string) => (
                                <Badge key={perm} variant="outline" className="text-xs">{ALL_ADMIN_TABS.find(t => t.value === perm)?.label || perm}</Badge>
                              ))}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => {
                              setSelectedPermUser(p.user_id);
                              setPermName(p.full_name || "");
                              setPermEmail("");
                              setSelectedPerms(getUserPerms(p.user_id));
                            }}>
                              <Pencil size={14} />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={async () => {
                              await supabase.from("admin_permissions").delete().eq("user_id", p.user_id);
                              toast.success("Perfil removido", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
                              setSelectedPermUser("");
                              setSelectedPerms([]);
                              fetchAll();
                            }}>
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Notification Settings */}
                <div className="mt-8 border-t pt-6 space-y-4">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <MessageSquare size={14} /> Configurações de Notificação
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Configure quais perfis admin recebem emails de confirmação e mensagens no WhatsApp quando uma reserva é efetivada.
                  </p>
                  {profiles.filter(p => getUserPerms(p.user_id).length > 0).map((p) => {
                    const ns = notificationSettings[p.user_id] || { receive_email_notifications: false, receive_whatsapp_notifications: false, whatsapp_number: "" };
                    return (
                      <div key={`notif-${p.user_id}`} className="border rounded-lg p-4 space-y-3">
                        <p className="font-medium text-sm">{p.full_name || "Sem nome"}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input
                              type="checkbox"
                              checked={ns.receive_email_notifications}
                              onChange={(e) => {
                                setNotificationSettings(prev => ({
                                  ...prev,
                                  [p.user_id]: { ...ns, receive_email_notifications: e.target.checked }
                                }));
                              }}
                              className="rounded"
                            />
                            Receber emails de confirmação
                          </label>
                          <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input
                              type="checkbox"
                              checked={ns.receive_whatsapp_notifications}
                              onChange={(e) => {
                                setNotificationSettings(prev => ({
                                  ...prev,
                                  [p.user_id]: { ...ns, receive_whatsapp_notifications: e.target.checked }
                                }));
                              }}
                              className="rounded"
                            />
                            Receber mensagens no WhatsApp
                          </label>
                        </div>
                        {ns.receive_whatsapp_notifications && (
                          <div className="space-y-1">
                            <Label className="text-xs">Número do WhatsApp</Label>
                            <Input
                              placeholder="5521999999999"
                              value={ns.whatsapp_number || ""}
                              onChange={(e) => {
                                setNotificationSettings(prev => ({
                                  ...prev,
                                  [p.user_id]: { ...ns, whatsapp_number: e.target.value }
                                }));
                              }}
                              className="max-w-xs"
                            />
                          </div>
                        )}
                        <Button size="sm" onClick={() => saveNotificationSettings(p.user_id, {
                          receive_email_notifications: ns.receive_email_notifications,
                          receive_whatsapp_notifications: ns.receive_whatsapp_notifications,
                          whatsapp_number: ns.whatsapp_number || "",
                        })}>
                          <Save size={14} className="mr-1" /> Salvar Notificações
                        </Button>
                      </div>
                    );
                  })}
                  {profiles.filter(p => getUserPerms(p.user_id).length > 0).length === 0 && (
                    <p className="text-muted-foreground text-center py-4 text-sm">Adicione perfis com permissões acima para configurar notificações.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Availability Management */}
          <TabsContent value="availability">
            <AvailabilityManager />
          </TabsContent>

        </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Admin;

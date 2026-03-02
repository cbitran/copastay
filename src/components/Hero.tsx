import { useState } from "react";
import { motion } from "framer-motion";
import { Star, Users, MapPin, Play } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import BookingModal from "@/components/BookingModal";
import heroImage from "@/assets/hero-copacabana.jpg";

const getYouTubeId = (url: string) => {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
};

const Hero = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [videoPopup, setVideoPopup] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const { data: content } = useQuery({
    queryKey: ["landing-content", "hero"],
    queryFn: async () => {
      const { data } = await supabase
        .from("landing_content")
        .select("content")
        .eq("section", "hero")
        .maybeSingle();
      return data?.content as any;
    },
  });

  const c = content || {};
  const titleLine1 = c.title_line1 || "Viva Copacabana";
  const titleLine2 = c.title_line2 || "como um Carioca";
  const subtitle = c.subtitle || "Apartamento exclusivo a poucos metros da praia. Conforto, segurança e a melhor experiência local.";
  const rating = c.rating || "4.97";
  const reviewsCount = c.reviews_count || "128";
  const badgeText = c.badge_text || "Copacabana, Rio de Janeiro";
  const quickInfo = c.quick_info || ["🛏 2 Quartos", "🚿 2 Banheiros", "👥 Até 6 hóspedes", "📶 Wi-Fi rápido"];
  const heroMediaUrl = c.hero_media_url || "";
  const heroMediaType = c.hero_media_type || "image";
  const heroImagePosition = c.hero_image_position || "center";

  // Determine background
  const ytId = heroMediaType === "video" && heroMediaUrl ? getYouTubeId(heroMediaUrl) : null;
  const directVideoUrl = heroMediaType === "video" && heroMediaUrl && !ytId ? heroMediaUrl : null;
  const bgImage = heroMediaType === "image" && heroMediaUrl
    ? heroMediaUrl
    : heroImage;

  const handleReserve = () => {
    setCalendarOpen(true);
  };

  return (
    <section id="hero" className="relative min-h-screen flex items-center overflow-hidden">
      <div className="absolute inset-0">
        {ytId ? (
          <img
            src={`https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`}
            alt="Hero background"
            className="w-full h-full object-cover"
          />
        ) : directVideoUrl ? (
          <video
            src={directVideoUrl}
            className="w-full h-full object-cover"
            autoPlay
            muted
            loop
            playsInline
          />
        ) : (
          <img src={bgImage} alt="Vista panorâmica da varanda do apartamento em Copacabana com vista para a praia" className="w-full h-full object-cover" style={{ objectPosition: heroImagePosition }} loading="eager" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/70 via-foreground/40 to-transparent" />
      </div>

      <div className="relative container mx-auto px-6 py-32">
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} className="max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="inline-flex items-center gap-2 bg-card/15 backdrop-blur-md border border-card/20 rounded-full px-4 py-2 mb-6">
            <MapPin size={14} className="text-accent" />
            <span className="text-sm font-medium text-primary-foreground">{badgeText}</span>
          </motion.div>

          <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-primary-foreground leading-tight mb-6">
            {titleLine1}<br /><span className="text-accent">{titleLine2}</span>
          </h1>

          <p className="text-lg md:text-xl text-primary-foreground/80 mb-8 max-w-lg font-light leading-relaxed">{subtitle}</p>

          <div className="flex items-center gap-4 mb-10">
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => <Star key={i} size={18} className="fill-accent text-accent" />)}
            </div>
            <span className="text-primary-foreground/70 text-sm">{rating} · {reviewsCount} avaliações</span>
            <div className="flex items-center gap-1 text-primary-foreground/70 text-sm"><Users size={14} /><span>Superhost</span></div>
          </div>

          <div className="flex flex-wrap gap-4">
            <button onClick={handleReserve} className="bg-ocean-gradient text-primary-foreground px-8 py-4 rounded-xl text-base font-semibold shadow-ocean hover:opacity-90 transition-all">Reservar Agora</button>
            {heroMediaType === "video" && heroMediaUrl ? (
              <button onClick={() => setVideoPopup(true)} className="bg-card/15 backdrop-blur-md border border-card/20 text-primary-foreground px-8 py-4 rounded-xl text-base font-semibold hover:bg-card/25 transition-all flex items-center gap-2">
                <Play size={18} /> Assistir Vídeo
              </button>
            ) : (
              <button onClick={() => {
                document.getElementById("galeria")?.scrollIntoView({ behavior: "smooth" });
                setTimeout(() => window.dispatchEvent(new CustomEvent("open-gallery-lightbox")), 500);
              }} className="bg-card/15 backdrop-blur-md border border-card/20 text-primary-foreground px-8 py-4 rounded-xl text-base font-semibold hover:bg-card/25 transition-all">Ver Fotos</button>
            )}
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-12 flex flex-wrap gap-6 text-primary-foreground/60 text-sm">
            {quickInfo.map((info: string, i: number) => <span key={i}>{info}</span>)}
          </motion.div>
        </motion.div>
      </div>

      {/* Video Popup */}
      <Dialog open={videoPopup} onOpenChange={setVideoPopup}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-foreground border-none">
          {ytId ? (
            <iframe
              src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
              className="w-full aspect-video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : heroMediaUrl ? (
            <video src={heroMediaUrl} className="w-full aspect-video" controls autoPlay />
          ) : null}
        </DialogContent>
      </Dialog>

      <BookingModal isOpen={calendarOpen} onClose={() => setCalendarOpen(false)} />
    </section>
  );
};

export default Hero;

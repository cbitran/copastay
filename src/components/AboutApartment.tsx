import { useState } from "react";
import { motion } from "framer-motion";
import { Wifi, Wind, Tv, ShieldCheck, UtensilsCrossed, Bath, BedDouble, Users, Ruler, MapPin, Camera, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import salaImg from "@/assets/sala.jpg";
import quartoImg from "@/assets/quarto.jpg";
import cozinhaImg from "@/assets/cozinha.jpg";
import varandaImg from "@/assets/varanda.jpg";
import copacabanaImg from "@/assets/copacabana-aerial.jpg";
import heroImg from "@/assets/hero-copacabana.jpg";

interface AboutApartmentProps {
  onOpenAvailability: () => void;
  onOpenAssistant: () => void;
}

const amenities = [
  { icon: Ruler, label: "85m²", desc: "Área total" },
  { icon: Users, label: "6 hóspedes", desc: "Capacidade" },
  { icon: BedDouble, label: "2 quartos", desc: "King size" },
  { icon: Bath, label: "2 banheiros", desc: "Completos" },
  { icon: Wifi, label: "Wi-Fi", desc: "Fibra 300mbps" },
  { icon: Wind, label: "Ar-condicionado", desc: "Split em todos os quartos" },
  { icon: UtensilsCrossed, label: "Cozinha", desc: "Totalmente equipada" },
  { icon: Tv, label: "Smart TV", desc: '55" com streaming' },
  { icon: ShieldCheck, label: "Segurança", desc: "Portaria 24h" },
  { icon: MapPin, label: "Localização", desc: "2 min da praia" },
];

const fallbackImages = [
  { src: salaImg, label: "Sala de Estar" },
  { src: quartoImg, label: "Quarto Principal" },
  { src: cozinhaImg, label: "Cozinha Equipada" },
  { src: varandaImg, label: "Varanda com Vista" },
  { src: copacabanaImg, label: "Praia de Copacabana" },
  { src: heroImg, label: "Vista da Varanda" },
];

const AboutApartment = ({ onOpenAvailability, onOpenAssistant }: AboutApartmentProps) => {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const { data: content } = useQuery({
    queryKey: ["landing-content", "about"],
    queryFn: async () => {
      const { data } = await supabase
        .from("landing_content")
        .select("content")
        .eq("section", "about")
        .maybeSingle();
      return data?.content as any;
    },
  });

  const { data: dbImages } = useQuery({
    queryKey: ["gallery-items-about"],
    queryFn: async () => {
      const { data } = await supabase
        .from("gallery_items")
        .select("*")
        .eq("is_active", true)
        .eq("media_type", "image")
        .order("sort_order", { ascending: true });
      return data || [];
    },
  });

  const getPublicUrl = (filePath: string) => {
    const { data } = supabase.storage.from("landing-media").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const photos = dbImages && dbImages.length > 0
    ? dbImages.map((item: any) => ({
        src: item.file_path.startsWith("http") ? item.file_path : getPublicUrl(item.file_path),
        label: item.label,
      }))
    : fallbackImages;

  // Show first 4 as preview thumbnails
  const previewPhotos = photos.slice(0, 4);

  const c = content || {};
  const sectionLabel = c.section_label || "Sobre o Apartamento";
  const title = c.title || "Seu Refúgio em Copacabana";
  const paragraph1 = c.paragraph1 || "Localizado no coração de Copacabana, nosso apartamento oferece a combinação perfeita de conforto moderno e charme carioca. Recém-reformado com acabamentos premium, cada detalhe foi pensado para proporcionar uma experiência inesquecível.";
  const paragraph2 = c.paragraph2 || "A poucos passos da areia, você terá acesso fácil aos melhores restaurantes, quiosques e pontos turísticos da cidade maravilhosa. Check-in autônomo, cozinha completa e todo o suporte que você precisa para uma estadia perfeita.";

  return (
    <section id="apartamento" className="py-20">
      <div className="container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <span className="text-sm font-semibold text-accent uppercase tracking-widest">{sectionLabel}</span>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-3 mb-6">{title}</h2>
            <p className="text-muted-foreground leading-relaxed mb-6">{paragraph1}</p>
            <p className="text-muted-foreground leading-relaxed mb-8">{paragraph2}</p>

            {/* Photo preview grid */}
            <div className="grid grid-cols-4 gap-2 mb-6 rounded-xl overflow-hidden">
              {previewPhotos.map((photo, i) => (
                <div key={i} className="aspect-square overflow-hidden cursor-pointer" onClick={() => setLightbox(i)}>
                  <img src={photo.src} alt={photo.label} className="w-full h-full object-cover hover:scale-110 transition-transform duration-300" loading="lazy" />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button onClick={() => setGalleryOpen(true)} className="bg-ocean-gradient text-primary-foreground px-6 py-3 rounded-xl text-sm font-semibold shadow-ocean hover:opacity-90 transition-all flex items-center gap-2">
                <Camera size={16} /> Ver Todas as Fotos ({photos.length})
              </button>
              <button onClick={onOpenAvailability} className="border border-border text-foreground px-6 py-3 rounded-xl text-sm font-semibold hover:bg-muted transition-colors">Ver Disponibilidade</button>
              <button onClick={onOpenAssistant} className="border border-border text-foreground px-6 py-3 rounded-xl text-sm font-semibold hover:bg-muted transition-colors">Falar com Anfitrião</button>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="grid grid-cols-2 gap-4">
            {amenities.map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="bg-card rounded-xl p-5 shadow-soft border border-border/50 hover:shadow-ocean/10 hover:border-primary/20 transition-all">
                <item.icon className="text-primary mb-3" size={24} />
                <h4 className="font-semibold text-foreground text-sm">{item.label}</h4>
                <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Photo Gallery Modal */}
      <Dialog open={galleryOpen} onOpenChange={setGalleryOpen}>
        <DialogContent className="max-w-5xl max-h-[85vh] flex flex-col">
          <h3 className="font-display text-xl font-bold mb-4 shrink-0">Fotos do Apartamento</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 overflow-y-auto flex-1 pr-1">
            {photos.map((photo, i) => (
              <div
                key={i}
                className="aspect-square overflow-hidden rounded-lg cursor-pointer group"
                onClick={() => { setGalleryOpen(false); setLightbox(i); }}
              >
                <img src={photo.src} alt={photo.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/10 transition-colors" />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Lightbox */}
      {lightbox !== null && (
        <div className="fixed inset-0 z-[60] bg-foreground/90 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <button onClick={() => setLightbox(null)} className="absolute top-6 right-6 text-primary-foreground/80 hover:text-primary-foreground"><X size={28} /></button>
          <button onClick={(e) => { e.stopPropagation(); setLightbox((lightbox - 1 + photos.length) % photos.length); }} className="absolute left-4 text-primary-foreground/80 hover:text-primary-foreground"><ChevronLeft size={36} /></button>
          <button onClick={(e) => { e.stopPropagation(); setLightbox((lightbox + 1) % photos.length); }} className="absolute right-4 text-primary-foreground/80 hover:text-primary-foreground"><ChevronRight size={36} /></button>
          <img src={photos[lightbox].src} alt={photos[lightbox].label} className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
          <div className="absolute bottom-6 text-center text-primary-foreground/80 text-sm">
            {photos[lightbox].label} · {lightbox + 1}/{photos.length}
          </div>
        </div>
      )}
    </section>
  );
};

export default AboutApartment;

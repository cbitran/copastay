import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Film, Play } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import salaImg from "@/assets/sala.jpg";
import quartoImg from "@/assets/quarto.jpg";
import cozinhaImg from "@/assets/cozinha.jpg";
import varandaImg from "@/assets/varanda.jpg";
import copacabanaImg from "@/assets/copacabana-aerial.jpg";
import heroImg from "@/assets/hero-copacabana.jpg";

const fallbackImages = [
  { src: salaImg, label: "Sala de Estar", category: "Sala", media_type: "image" },
  { src: quartoImg, label: "Quarto Principal", category: "Quarto", media_type: "image" },
  { src: cozinhaImg, label: "Cozinha Equipada", category: "Cozinha", media_type: "image" },
  { src: varandaImg, label: "Varanda com Vista", category: "Varanda", media_type: "image" },
  { src: copacabanaImg, label: "Praia de Copacabana", category: "Vista", media_type: "image" },
  { src: heroImg, label: "Vista da Varanda", category: "Vista", media_type: "image" },
];

const getYouTubeId = (url: string) => {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
};

const Gallery = () => {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [videoPopup, setVideoPopup] = useState<string | null>(null);

  // Listen for open-gallery-lightbox event from Hero
  useEffect(() => {
    const handler = () => setLightbox(0);
    window.addEventListener("open-gallery-lightbox", handler);
    return () => window.removeEventListener("open-gallery-lightbox", handler);
  }, []);

  const { data: dbItems } = useQuery({
    queryKey: ["gallery-items"],
    queryFn: async () => {
      const { data } = await supabase
        .from("gallery_items")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      return data || [];
    },
  });

  const { data: localManifestItems } = useQuery({
    queryKey: ["local-media-manifest"],
    queryFn: async () => {
      try {
        const res = await fetch("/local-media-manifest.json", { cache: "no-store" });
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    },
  });

  const getPublicUrl = (filePath: string) => {
    if (!filePath) return "";
    if (filePath.startsWith("http://") || filePath.startsWith("https://") || filePath.startsWith("/")) {
      return filePath;
    }
    const { data } = supabase.storage.from("landing-media").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const sourceItems = dbItems && dbItems.length > 0
    ? dbItems
    : (localManifestItems && localManifestItems.length > 0
      ? localManifestItems.map((item: any, idx: number) => ({
          ...item,
          file_path: item.file,
          sort_order: idx,
          is_active: true,
        }))
      : []);

  const images = sourceItems.length > 0
    ? sourceItems.map((item: any) => {
        const isYouTube = item.media_type === "video" && getYouTubeId(item.file_path);
        return {
          src: isYouTube
            ? `https://img.youtube.com/vi/${getYouTubeId(item.file_path)}/hqdefault.jpg`
            : getPublicUrl(item.file_path),
          label: item.label,
          category: item.category,
          media_type: item.media_type,
          file_path: item.file_path,
        };
      })
    : fallbackImages.map(img => ({ ...img, file_path: "" }));

  const handleClick = (index: number) => {
    const img = images[index];
    if (img.media_type === "video") {
      const ytId = getYouTubeId(img.file_path);
      if (ytId) {
        setVideoPopup(`https://www.youtube.com/embed/${ytId}?autoplay=1`);
      } else {
        setVideoPopup(img.src);
      }
    } else {
      setLightbox(index);
    }
  };

  const closeLightbox = () => setLightbox(null);
  const prev = () => setLightbox((i) => (i !== null ? (i - 1 + images.length) % images.length : null));
  const next = () => setLightbox((i) => (i !== null ? (i + 1) % images.length : null));

  return (
    <section id="galeria" className="py-20 bg-sand-gradient">
      <div className="container mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">Conheça Cada Detalhe</h2>
          <p className="text-muted-foreground max-w-md mx-auto">Um espaço pensado para sua melhor experiência em Copacabana.</p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {images.map((img, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`relative group cursor-pointer overflow-hidden rounded-xl ${i === 0 ? "col-span-2 row-span-2" : ""}`}
              onClick={() => handleClick(i)}
            >
              <img
                src={img.src}
                alt={img.label}
                className="w-full h-full object-cover aspect-square group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              {img.media_type === "video" && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-card/80 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Play size={24} className="text-foreground ml-1" />
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/20 transition-colors duration-300" />
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-foreground/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-sm font-medium text-primary-foreground flex items-center gap-1">
                  {img.media_type === "video" && <Film size={14} />}
                  {img.label}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Image Lightbox */}
      {lightbox !== null && (
        <div className="fixed inset-0 z-50 bg-foreground/90 flex items-center justify-center p-4" onClick={closeLightbox}>
          <button onClick={closeLightbox} className="absolute top-6 right-6 text-primary-foreground/80 hover:text-primary-foreground"><X size={28} /></button>
          <button onClick={(e) => { e.stopPropagation(); prev(); }} className="absolute left-4 text-primary-foreground/80 hover:text-primary-foreground"><ChevronLeft size={36} /></button>
          <button onClick={(e) => { e.stopPropagation(); next(); }} className="absolute right-4 text-primary-foreground/80 hover:text-primary-foreground"><ChevronRight size={36} /></button>
          <img src={images[lightbox].src} alt={images[lightbox].label} className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
          <div className="absolute bottom-6 text-center text-primary-foreground/80 text-sm">
            {images[lightbox].label} · {lightbox + 1}/{images.length}
          </div>
        </div>
      )}

      {/* Video Popup */}
      <Dialog open={!!videoPopup} onOpenChange={() => setVideoPopup(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-foreground border-none">
          {videoPopup && (
            videoPopup.includes("youtube.com") ? (
              <iframe
                src={videoPopup}
                className="w-full aspect-video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video src={videoPopup} className="w-full aspect-video" controls autoPlay />
            )
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default Gallery;

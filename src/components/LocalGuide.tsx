import { motion } from "framer-motion";
import { MapPin, UtensilsCrossed, ShoppingCart, Pill, Coffee, Dumbbell, Bus, Landmark } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const categoryIcons: Record<string, any> = {
  restaurantes: UtensilsCrossed,
  supermercados: ShoppingCart,
  farmacias: Pill,
  padarias: Coffee,
  academias: Dumbbell,
  transporte: Bus,
  atracoes: Landmark,
};

const categoryLabels: Record<string, string> = {
  restaurantes: "Onde Comer",
  supermercados: "Supermercados",
  farmacias: "Farmácias",
  padarias: "Padarias & Cafés",
  academias: "Academias",
  transporte: "Transporte",
  atracoes: "Atrações",
};

const defaultPlaces = [
  { category: "restaurantes", name: "Restaurante Amir", desc: "Culinária árabe premiada, a 5 min a pé", distance: "350m" },
  { category: "restaurantes", name: "Galeto Sat's", desc: "Galeto carioca clássico desde 1962", distance: "200m" },
  { category: "restaurantes", name: "Cervantes", desc: "Famoso sanduíche com abacaxi, aberto até tarde", distance: "400m" },
  { category: "restaurantes", name: "Azumi", desc: "Melhor japonês de Copacabana", distance: "300m" },
  { category: "supermercados", name: "Zona Sul", desc: "Supermercado completo e de qualidade", distance: "150m" },
  { category: "supermercados", name: "Mundial", desc: "Variedade e bons preços", distance: "400m" },
  { category: "farmacias", name: "Drogaria Venancio", desc: "Rede com atendimento 24h", distance: "100m" },
  { category: "farmacias", name: "Drogasil", desc: "Farmácia completa e bem localizada", distance: "250m" },
  { category: "padarias", name: "Confeitaria Colombo", desc: "Tradição carioca desde 1894 (filial Copa)", distance: "500m" },
  { category: "padarias", name: "Talho Capixaba", desc: "Pães artesanais e café da manhã incrível", distance: "600m" },
  { category: "transporte", name: "Metrô Cantagalo", desc: "Estação mais próxima, linha 1", distance: "300m" },
  { category: "transporte", name: "Metrô Siqueira Campos", desc: "Estação alternativa, linha 1", distance: "500m" },
  { category: "atracoes", name: "Forte de Copacabana", desc: "Confeitaria Colombo com vista para o mar", distance: "800m" },
  { category: "atracoes", name: "Praia de Copacabana", desc: "A 2 minutos a pé do apartamento", distance: "100m" },
];

const LocalGuide = () => {
  const { data: address } = useQuery({
    queryKey: ["landing-content", "apartment_address"],
    queryFn: async () => {
      const { data } = await supabase
        .from("landing_content")
        .select("content")
        .eq("section", "apartment_address")
        .maybeSingle();
      return (data?.content as any) || {};
    },
  });

  const { data: guidePlaces } = useQuery({
    queryKey: ["landing-content", "local_guide"],
    queryFn: async () => {
      const { data } = await supabase
        .from("landing_content")
        .select("content")
        .eq("section", "local_guide")
        .maybeSingle();
      return (data?.content as any)?.places || null;
    },
  });

  const places = guidePlaces || defaultPlaces;

  // Group by category
  const grouped = places.reduce((acc: Record<string, any[]>, place: any) => {
    if (!acc[place.category]) acc[place.category] = [];
    acc[place.category].push(place);
    return acc;
  }, {});

  const categories = Object.keys(grouped);

  return (
    <section id="guia-local" className="py-20 bg-muted/30">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="text-sm font-semibold text-accent uppercase tracking-widest">Guia Local</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-3 mb-4">
            Tudo Pertinho de Você
          </h2>
          {address?.full_address && (
            <p className="text-muted-foreground flex items-center justify-center gap-2 mb-2">
              <MapPin size={16} className="text-primary" />
              {address.full_address}
            </p>
          )}
          <p className="text-muted-foreground max-w-lg mx-auto text-sm">
            Conheça os melhores estabelecimentos e serviços ao redor do apartamento.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, ci) => {
            const Icon = categoryIcons[cat] || MapPin;
            const label = categoryLabels[cat] || cat;
            return (
              <motion.div
                key={cat}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: ci * 0.08 }}
                className="bg-card rounded-xl p-6 border border-border/50 shadow-soft"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-ocean-light flex items-center justify-center">
                    <Icon size={20} className="text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground">{label}</h3>
                </div>
                <div className="space-y-3">
                  {grouped[cat].map((place: any, i: number) => (
                    <div key={i} className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-foreground">{place.name}</p>
                        <p className="text-xs text-muted-foreground">{place.desc}</p>
                      </div>
                      {place.distance && (
                        <span className="text-xs text-primary font-medium whitespace-nowrap mt-0.5">{place.distance}</span>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default LocalGuide;

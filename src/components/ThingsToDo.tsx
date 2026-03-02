import { useState } from "react";
import { motion } from "framer-motion";
import { Mountain, Waves, Landmark, UtensilsCrossed, Music, Camera, Sun, Palmtree } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import copacabanaImg from "@/assets/copacabana-aerial.jpg";

const activities = [
  {
    icon: Waves,
    name: "Praia de Copacabana",
    desc: "A praia mais famosa do mundo, a 2 minutos a pé",
    bestTime: "6h às 10h ou após 16h",
    highlights: "Caminhada no calçadão, quiosques, esportes na areia e mar para banho.",
    tip: "Leve dinheiro/cartão para cadeiras e barracas, e prefira postos com mais movimento.",
  },
  {
    icon: Landmark,
    name: "Forte de Copacabana",
    desc: "Café com vista panorâmica no histórico forte militar",
    bestTime: "Manhã até o início da tarde",
    highlights: "Museu histórico, vista da orla e confeitaria com visual marcante.",
    tip: "Chegue cedo nos fins de semana para evitar fila na cafeteria.",
  },
  {
    icon: Mountain,
    name: "Pão de Açúcar",
    desc: "Passeio de bondinho com vista de 360° do Rio",
    bestTime: "Fim de tarde para pôr do sol",
    highlights: "Vista completa da Baía de Guanabara, Urca e praias da Zona Sul.",
    tip: "Compre ingresso antecipado para reduzir tempo de espera.",
  },
  {
    icon: Sun,
    name: "Cristo Redentor",
    desc: "Uma das 7 maravilhas do mundo moderno",
    bestTime: "Antes das 9h ou depois das 15h",
    highlights: "Mirante no Corcovado com visão ampla da cidade.",
    tip: "Dias de céu limpo têm melhor visibilidade; leve uma camada leve de roupa.",
  },
  {
    icon: Palmtree,
    name: "Praia do Leme",
    desc: "Vizinha de Copa, mais tranquila e igualmente linda",
    bestTime: "Manhã e fim de tarde",
    highlights: "Ambiente mais calmo, ótimo para famílias e banho de mar.",
    tip: "Caminhe até o mirante do Leme para fotos excelentes.",
  },
  {
    icon: UtensilsCrossed,
    name: "Restaurantes Locais",
    desc: "Gastronomia carioca de primeira no entorno",
    bestTime: "Almoço entre 12h e 14h, jantar após 19h",
    highlights: "Cozinha brasileira, frutos do mar e opções internacionais.",
    tip: "Reserve antes para jantar em horários de pico.",
  },
  {
    icon: Camera,
    name: "Calçadão de Copacabana",
    desc: "O icônico calçadão com ondas portuguesas",
    bestTime: "Amanhecer e pôr do sol",
    highlights: "Paisagem clássica do Rio para caminhada, corrida e fotos.",
    tip: "Ideal para passeio curto entre a praia e os comércios locais.",
  },
  {
    icon: Music,
    name: "Vida Noturna",
    desc: "Bares, shows e a energia única do Rio à noite",
    bestTime: "Quinta a sábado, após 20h",
    highlights: "Bares com música ao vivo, samba e cocktails autorais.",
    tip: "Para deslocamentos noturnos, prefira apps de transporte.",
  },
];

const ThingsToDo = () => {
  const [selectedActivity, setSelectedActivity] = useState<(typeof activities)[number] | null>(null);

  return (
    <section className="py-20 relative overflow-hidden">
      <div className="absolute inset-0 opacity-5">
        <img src={copacabanaImg} alt="" className="w-full h-full object-cover" />
      </div>
      <div className="relative container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="text-sm font-semibold text-accent uppercase tracking-widest">Explore</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-3 mb-4">
            O que Fazer em Copacabana
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Descubra tudo que a Cidade Maravilhosa tem a oferecer pertinho de você.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {activities.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="bg-card/80 backdrop-blur-sm rounded-xl p-5 border border-border/50 shadow-soft hover:shadow-ocean/10 hover:border-primary/20 transition-all group cursor-pointer"
              onClick={() => setSelectedActivity(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedActivity(item);
                }
              }}
            >
              <div className="w-10 h-10 rounded-lg bg-ocean-light flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <item.icon size={20} className="text-primary group-hover:text-primary-foreground transition-colors" />
              </div>
              <h4 className="font-semibold text-foreground text-sm mb-1">{item.name}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              <Button
                variant="link"
                className="h-auto p-0 mt-2 text-xs text-primary"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedActivity(item);
                }}
              >
                Ver detalhes
              </Button>
            </motion.div>
          ))}
        </div>
      </div>

      <Dialog open={!!selectedActivity} onOpenChange={(open) => !open && setSelectedActivity(null)}>
        <DialogContent className="sm:max-w-lg">
          {selectedActivity && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <selectedActivity.icon size={18} className="text-primary" />
                  {selectedActivity.name}
                </DialogTitle>
                <DialogDescription>{selectedActivity.desc}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="font-medium text-foreground">Melhor horário</p>
                  <p className="text-muted-foreground">{selectedActivity.bestTime}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="font-medium text-foreground">O que esperar</p>
                  <p className="text-muted-foreground">{selectedActivity.highlights}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="font-medium text-foreground">Dica local</p>
                  <p className="text-muted-foreground">{selectedActivity.tip}</p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default ThingsToDo;

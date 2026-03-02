import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    name: "Marina Costa",
    city: "São Paulo, SP",
    rating: 5,
    comment: "Apartamento incrível! A vista da varanda é de tirar o fôlego. Tudo impecável, super limpo e bem localizado. Voltarei com certeza!",
    date: "Janeiro 2026",
    initials: "MC",
  },
  {
    name: "Carlos Mendez",
    city: "Buenos Aires, AR",
    rating: 5,
    comment: "Ubicación perfecta, departamento hermoso y el anfitrión muy atento. La mejor experiencia en Río. Totalmente recomendado!",
    date: "Dezembro 2025",
    initials: "CM",
  },
  {
    name: "Ana & Pedro",
    city: "Lisboa, PT",
    rating: 5,
    comment: "Ficámos encantados com o apartamento. Moderno, confortável e a localização é perfeita. O check-in foi super fácil. Recomendamos!",
    date: "Novembro 2025",
    initials: "AP",
  },
  {
    name: "Julia Santos",
    city: "Brasília, DF",
    rating: 5,
    comment: "Melhor custo-benefício de Copacabana! Muito melhor que hotel. A cozinha equipada foi perfeita para nossa família.",
    date: "Outubro 2025",
    initials: "JS",
  },
];

const Testimonials = () => {
  return (
    <section id="depoimentos" className="py-20 bg-sand-gradient">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="text-sm font-semibold text-accent uppercase tracking-widest">Depoimentos</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-3 mb-4">
            O que Nossos Hóspedes Dizem
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Mais de 128 avaliações com nota média 4.97
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {testimonials.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-card rounded-2xl p-6 shadow-soft border border-border/50"
            >
              <div className="flex items-center gap-1 mb-4">
                {[...Array(t.rating)].map((_, j) => (
                  <Star key={j} size={14} className="fill-accent text-accent" />
                ))}
              </div>
              <p className="text-foreground/80 text-sm leading-relaxed mb-5 italic">
                "{t.comment}"
              </p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-ocean-gradient flex items-center justify-center text-primary-foreground text-xs font-bold">
                  {t.initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.city} · {t.date}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;

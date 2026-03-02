import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const hardcodedFaqs = [
  { q: "Qual o horário de check-in e check-out?", a: "Check-in a partir das 15h e check-out até às 11h. Horários flexíveis podem ser combinados com antecedência, sujeito à disponibilidade." },
  { q: "O apartamento tem garagem?", a: "O edifício possui estacionamento rotativo. Também há estacionamentos privados próximos com preços acessíveis. Consulte-nos para mais detalhes." },
  { q: "Aceita animais de estimação?", a: "Sim! Aceitamos pets de pequeno porte (até 10kg). Favor informar no momento da reserva para que possamos preparar tudo." },
  { q: "Qual a política de cancelamento?", a: "Cancelamento gratuito até 7 dias antes do check-in. Cancelamentos com menos de 7 dias terão reembolso de 50%. Não comparecimento não tem reembolso." },
  { q: "É necessário pagar caução?", a: "Sim, solicitamos uma caução de R$ 500 que é devolvida integralmente após a vistoria do checkout, em até 7 dias úteis." },
  { q: "Quais documentos são necessários?", a: "Documento de identidade com foto (RG, CNH ou passaporte) de todos os hóspedes maiores de 18 anos. Para estrangeiros, passaporte válido." },
  { q: "Como funciona a limpeza?", a: "O apartamento é entregue higienizado. Para estadias acima de 7 dias, oferecemos limpeza intermediária inclusa. Limpezas extras podem ser solicitadas." },
];

const FAQSection = () => {
  const [open, setOpen] = useState<number | null>(null);

  const { data: dbFaqs } = useQuery({
    queryKey: ["faq-items-public"],
    queryFn: async () => {
      const { data } = await supabase
        .from("faq_items")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      return data || [];
    },
  });

  const faqs = dbFaqs && dbFaqs.length > 0
    ? dbFaqs.map((f: any) => ({ q: f.question, a: f.answer }))
    : hardcodedFaqs;

  return (
    <section id="faq" className="py-20">
      <div className="container mx-auto px-6 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="text-sm font-semibold text-accent uppercase tracking-widest">FAQ</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-3 mb-4">
            Perguntas Frequentes
          </h2>
        </motion.div>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="bg-card rounded-xl border border-border/50 overflow-hidden"
            >
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-left"
              >
                <span className="text-sm font-semibold text-foreground pr-4">{faq.q}</span>
                <ChevronDown
                  size={18}
                  className={`text-muted-foreground shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`}
                />
              </button>
              <AnimatePresence>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <p className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;

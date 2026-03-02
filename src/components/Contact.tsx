import { motion } from "framer-motion";
import { useState } from "react";
import { Send, MessageCircle, Instagram, Mail } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", message: "" });

  const { data: content } = useQuery({
    queryKey: ["landing-content", "contact"],
    queryFn: async () => {
      const { data } = await supabase
        .from("landing_content")
        .select("content")
        .eq("section", "contact")
        .maybeSingle();
      return data?.content as any;
    },
  });

  const c = content || {};
  const sectionLabel = c.section_label || "Contato";
  const title = c.title || "Fale Conosco";
  const subtitle = c.subtitle || "Tire suas dúvidas ou solicite um orçamento personalizado.";
  const whatsapp = c.whatsapp || "+55 21 99999-9999";
  const instagram = c.instagram || "@copacabanastay";
  const email = c.email || "contato@copacabanastay.com";

  const whatsappLink = `https://wa.me/${whatsapp.replace(/\D/g, "")}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }
    const { error } = await supabase.from("contact_messages").insert({
      name: form.name,
      email: form.email,
      whatsapp: form.whatsapp || null,
      message: form.message,
    });
    if (error) {
      toast.error("Erro ao enviar mensagem.");
      return;
    }
    toast.success("Mensagem enviada! Responderemos em breve.");
    setForm({ name: "", email: "", whatsapp: "", message: "" });
  };

  return (
    <section id="contato" className="py-20 bg-sand-gradient">
      <div className="container mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
          <span className="text-sm font-semibold text-accent uppercase tracking-widest">{sectionLabel}</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-3 mb-4">{title}</h2>
          <p className="text-muted-foreground max-w-md mx-auto">{subtitle}</p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
          <motion.form initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-foreground mb-1.5 block">Nome *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="Seu nome" maxLength={100} />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1.5 block">Email *</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="seu@email.com" maxLength={255} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">WhatsApp</label>
              <input type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="+55 21 99999-9999" maxLength={20} />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">Mensagem *</label>
              <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={4} className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none" placeholder="Conte-nos sobre sua viagem, datas desejadas..." maxLength={1000} />
            </div>
            <button type="submit" className="w-full bg-ocean-gradient text-primary-foreground py-3.5 rounded-xl text-sm font-semibold shadow-ocean hover:opacity-90 transition-all flex items-center justify-center gap-2">
              <Send size={16} /> Enviar Mensagem
            </button>
          </motion.form>

          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="space-y-6">
            <div className="bg-card rounded-2xl p-6 border border-border/50 shadow-soft space-y-4">
              <h3 className="font-display text-lg font-semibold text-foreground">Contato Direto</h3>
              <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-foreground/80 hover:text-primary transition-colors">
                <div className="w-10 h-10 rounded-lg bg-ocean-light flex items-center justify-center"><MessageCircle size={18} className="text-primary" /></div>
                WhatsApp: {whatsapp}
              </a>
              <a href={`https://instagram.com/${instagram.replace("@", "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-foreground/80 hover:text-primary transition-colors">
                <div className="w-10 h-10 rounded-lg bg-gold-light flex items-center justify-center"><Instagram size={18} className="text-accent" /></div>
                {instagram}
              </a>
              <a href={`mailto:${email}`} className="flex items-center gap-3 text-sm text-foreground/80 hover:text-primary transition-colors">
                <div className="w-10 h-10 rounded-lg bg-ocean-light flex items-center justify-center"><Mail size={18} className="text-primary" /></div>
                {email}
              </a>
            </div>

            <div className="bg-card rounded-2xl overflow-hidden border border-border/50 shadow-soft">
              <iframe title="Localização Copacabana" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3673.941!2d-43.178!3d-22.971!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjLCsDU4JzE2LjAiUyA0M8KwMTAnNDAuOCJX!5e0!3m2!1spt-BR!2sbr!4v1" width="100%" height="250" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Contact;

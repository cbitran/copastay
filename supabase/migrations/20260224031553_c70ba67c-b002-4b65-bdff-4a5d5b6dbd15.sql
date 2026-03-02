
-- Knowledge base for the virtual assistant
CREATE TABLE public.assistant_knowledge (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'geral',
  title text NOT NULL,
  content text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.assistant_knowledge ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage assistant knowledge" ON public.assistant_knowledge
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view active knowledge" ON public.assistant_knowledge
  FOR SELECT USING (is_active = true);

CREATE TRIGGER update_assistant_knowledge_updated_at
  BEFORE UPDATE ON public.assistant_knowledge
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Landing page editable content
CREATE TABLE public.landing_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section text NOT NULL UNIQUE,
  content jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.landing_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage landing content" ON public.landing_content
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view landing content" ON public.landing_content
  FOR SELECT USING (true);

CREATE TRIGGER update_landing_content_updated_at
  BEFORE UPDATE ON public.landing_content
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed default landing page content
INSERT INTO public.landing_content (section, content) VALUES
('hero', '{"title_line1": "Viva Copacabana", "title_line2": "como um Carioca", "subtitle": "Apartamento exclusivo a poucos metros da praia. Conforto, segurança e a melhor experiência local.", "rating": "4.97", "reviews_count": "128", "badge_text": "Copacabana, Rio de Janeiro", "quick_info": ["🛏 2 Quartos", "🚿 2 Banheiros", "👥 Até 6 hóspedes", "📶 Wi-Fi rápido"]}'),
('about', '{"section_label": "Sobre o Apartamento", "title": "Seu Refúgio em Copacabana", "paragraph1": "Localizado no coração de Copacabana, nosso apartamento oferece a combinação perfeita de conforto moderno e charme carioca. Recém-reformado com acabamentos premium, cada detalhe foi pensado para proporcionar uma experiência inesquecível.", "paragraph2": "A poucos passos da areia, você terá acesso fácil aos melhores restaurantes, quiosques e pontos turísticos da cidade maravilhosa. Check-in autônomo, cozinha completa e todo o suporte que você precisa para uma estadia perfeita."}'),
('contact', '{"section_label": "Contato", "title": "Fale Conosco", "subtitle": "Tire suas dúvidas ou solicite um orçamento personalizado.", "whatsapp": "+55 21 99999-9999", "instagram": "@copacabanastay", "email": "contato@copacabanastay.com"}');

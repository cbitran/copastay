-- Default legal content for public pages (idempotent)
INSERT INTO public.landing_content (section, content)
SELECT
  'terms_of_use',
  jsonb_build_object(
    'body',
    '# Termos de Uso\n\nAo utilizar o Copacabana Stay, você concorda com estas condições:\n\n1. Fornecer dados reais no cadastro e durante a reserva.\n2. Respeitar as regras do imóvel, condomínio e legislação local.\n3. Entender que a reserva é confirmada somente após pagamento aprovado.\n4. Concordar com as políticas de cancelamento e reembolso vigentes no momento da contratação.'
  )
WHERE NOT EXISTS (SELECT 1 FROM public.landing_content WHERE section = 'terms_of_use');

INSERT INTO public.landing_content (section, content)
SELECT
  'privacy_policy',
  jsonb_build_object(
    'body',
    '# Política de Privacidade\n\nColetamos e tratamos dados pessoais necessários para:\n\n- cadastro e autenticação de conta;\n- gestão de reservas e pagamentos;\n- atendimento e comunicações operacionais.\n\nNão comercializamos seus dados pessoais. O compartilhamento com terceiros ocorre apenas quando necessário para prestação do serviço (ex.: meios de pagamento e envio de e-mails) e conforme a legislação aplicável.'
  )
WHERE NOT EXISTS (SELECT 1 FROM public.landing_content WHERE section = 'privacy_policy');

INSERT INTO public.landing_content (section, content)
SELECT
  'cookie_policy',
  jsonb_build_object(
    'body',
    '# Política de Cookies\n\nUtilizamos cookies para melhorar a experiência de navegação.\n\n- **Necessários**: essenciais para funcionamento e segurança do site.\n- **Análise**: ajudam a entender o uso da plataforma e melhorar desempenho.\n- **Marketing**: permitem personalização de campanhas e comunicações.\n\nVocê pode aceitar, recusar cookies opcionais ou ajustar preferências a qualquer momento.'
  )
WHERE NOT EXISTS (SELECT 1 FROM public.landing_content WHERE section = 'cookie_policy');

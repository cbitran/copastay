-- Idempotent defaults for local/staging environments
INSERT INTO public.landing_content (section, content)
SELECT
  'sections_visibility',
  '{
    "hero": true,
    "about": true,
    "copacabana": true,
    "things_to_do": true,
    "local_guide": true,
    "testimonials": true,
    "faq": true,
    "contact": true
  }'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM public.landing_content WHERE section = 'sections_visibility'
);

INSERT INTO public.landing_content (section, content)
SELECT
  'cancellation_policy',
  '{"hours_before": 48, "penalty_percent": 30}'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM public.landing_content WHERE section = 'cancellation_policy'
);

INSERT INTO public.faq_items (question, answer, sort_order, is_active)
SELECT * FROM (
  VALUES
    ('Qual é o horário de check-in e check-out?', 'Check-in a partir das 14h e check-out até 11h.', 1, true),
    ('O apartamento aceita pets?', 'Consulte previamente o anfitrião para validação de regras de pets.', 2, true),
    ('Existe internet no imóvel?', 'Sim, o apartamento possui Wi-Fi de alta velocidade.', 3, true)
) AS defaults(question, answer, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.faq_items);

INSERT INTO public.assistant_knowledge (category, title, content, sort_order, is_active)
SELECT * FROM (
  VALUES
    ('regras', 'Check-in e Check-out', 'Check-in a partir das 14h e check-out até 11h.', 1, true),
    ('localizacao', 'Praia de Copacabana', 'O imóvel está próximo à praia e ao comércio local.', 2, true),
    ('suporte', 'Contato do anfitrião', 'Para dúvidas específicas use WhatsApp: (21) 99999-9999.', 3, true)
) AS defaults(category, title, content, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.assistant_knowledge);

INSERT INTO public.availability (date, is_available, price_per_night, min_nights, notes)
SELECT
  d::date,
  true,
  350,
  2,
  null
FROM generate_series(current_date, current_date + interval '120 days', interval '1 day') AS d
ON CONFLICT (date) DO NOTHING;

-- Helper to promote a user to admin by e-mail after signup.
CREATE OR REPLACE FUNCTION public.promote_user_to_admin(_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid;
BEGIN
  SELECT id INTO _user_id
  FROM auth.users
  WHERE lower(email) = lower(_email)
  LIMIT 1;

  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'User not found for email: %', _email;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.notification_settings (user_id)
  VALUES (_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN _user_id;
END;
$$;

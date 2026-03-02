
-- Pricing table for per-day pricing with progressive increment per guest
CREATE TABLE public.pricing_rules (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  base_price numeric NOT NULL DEFAULT 350,
  extra_guest_percent numeric NOT NULL DEFAULT 15,
  max_guests integer NOT NULL DEFAULT 6,
  min_nights integer NOT NULL DEFAULT 2,
  is_default boolean NOT NULL DEFAULT false,
  valid_from date,
  valid_until date,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage pricing" ON public.pricing_rules FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Anyone can view active pricing" ON public.pricing_rules FOR SELECT USING (is_active = true);

-- Seed default pricing
INSERT INTO public.pricing_rules (name, base_price, extra_guest_percent, max_guests, min_nights, is_default)
VALUES ('Padrão', 350, 15, 6, 2, true);

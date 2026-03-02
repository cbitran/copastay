
CREATE TABLE public.calendar_sync_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  google_calendar_id text NOT NULL DEFAULT '',
  sync_enabled boolean NOT NULL DEFAULT false,
  last_sync_at timestamp with time zone,
  sync_direction text NOT NULL DEFAULT 'both',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.calendar_sync_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage calendar settings" ON public.calendar_sync_settings
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view calendar settings" ON public.calendar_sync_settings
  FOR SELECT USING (true);

-- Insert default row
INSERT INTO public.calendar_sync_settings (google_calendar_id, sync_enabled) VALUES ('', false);

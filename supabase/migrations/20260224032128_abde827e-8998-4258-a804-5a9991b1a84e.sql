
-- Storage bucket for landing page media
INSERT INTO storage.buckets (id, name, public) VALUES ('landing-media', 'landing-media', true);

-- Allow anyone to view landing media
CREATE POLICY "Anyone can view landing media" ON storage.objects
  FOR SELECT USING (bucket_id = 'landing-media');

-- Only admins can upload/update/delete landing media
CREATE POLICY "Admins can upload landing media" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'landing-media' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update landing media" ON storage.objects
  FOR UPDATE USING (bucket_id = 'landing-media' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete landing media" ON storage.objects
  FOR DELETE USING (bucket_id = 'landing-media' AND has_role(auth.uid(), 'admin'::app_role));

-- Table to track gallery items with metadata
CREATE TABLE public.gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_path text NOT NULL,
  label text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Geral',
  media_type text NOT NULL DEFAULT 'image',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active gallery items" ON public.gallery_items
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage gallery items" ON public.gallery_items
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

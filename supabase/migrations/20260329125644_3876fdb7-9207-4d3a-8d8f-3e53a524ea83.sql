
-- Create cards table
CREATE TABLE public.cards (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT '',
  linkedin TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL DEFAULT '',
  card_image_url TEXT NOT NULL DEFAULT '',
  capabilities TEXT[] NOT NULL DEFAULT ARRAY['Projection Mapping', '3D Animation', 'VR / AR', 'Immersive Activations'],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;

-- Anyone can read cards (for QR code scanning from any device)
CREATE POLICY "Cards are publicly readable"
  ON public.cards FOR SELECT
  USING (true);

-- Anyone can insert cards
CREATE POLICY "Anyone can create cards"
  ON public.cards FOR INSERT
  WITH CHECK (true);

-- Anyone can update cards
CREATE POLICY "Anyone can update cards"
  ON public.cards FOR UPDATE
  USING (true);

-- Anyone can delete cards
CREATE POLICY "Anyone can delete cards"
  ON public.cards FOR DELETE
  USING (true);

-- Create storage bucket for card assets
INSERT INTO storage.buckets (id, name, public)
VALUES ('card-assets', 'card-assets', true);

-- Public read access for card assets
CREATE POLICY "Card assets are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'card-assets');

-- Anyone can upload card assets
CREATE POLICY "Anyone can upload card assets"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'card-assets');

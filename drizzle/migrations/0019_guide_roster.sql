ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS checked_in_at timestamptz;

CREATE TABLE public.tour_guide_links (
  tour_id uuid PRIMARY KEY REFERENCES public.tours(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.tour_guide_links TO service_role;
ALTER TABLE public.tour_guide_links ENABLE ROW LEVEL SECURITY;
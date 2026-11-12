ALTER TABLE public.tours
  ADD COLUMN walking_level text NOT NULL DEFAULT '' CHECK (walking_level IN ('', 'easy', 'moderate', 'active')),
  ADD COLUMN walking_distance text NOT NULL DEFAULT '',
  ADD COLUMN walking_note text NOT NULL DEFAULT '';

ALTER TABLE public.tour_boarding_points
  ADD COLUMN photo_url text NOT NULL DEFAULT '',
  ADD COLUMN find_tip text NOT NULL DEFAULT '';

CREATE TABLE public.tour_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id uuid NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  reservation_id uuid NOT NULL UNIQUE REFERENCES public.reservations(id) ON DELETE CASCADE,
  reviewer_name text NOT NULL DEFAULT '',
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content text NOT NULL DEFAULT '' CHECK (char_length(content) <= 1000),
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tour_reviews_tour_idx ON public.tour_reviews(tour_id);

GRANT SELECT ON public.tour_reviews TO anon, authenticated;
GRANT ALL ON public.tour_reviews TO service_role;
ALTER TABLE public.tour_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visible reviews are publicly readable" ON public.tour_reviews
  FOR SELECT TO anon, authenticated USING (is_hidden = false);
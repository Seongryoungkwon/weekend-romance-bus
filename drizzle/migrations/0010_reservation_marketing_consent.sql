ALTER TABLE public.reservations
  ADD COLUMN marketing_consent boolean NOT NULL DEFAULT false,
  ADD COLUMN marketing_consent_at timestamptz;

CREATE OR REPLACE FUNCTION public.create_reservation_with_marketing(
  p_tour_id uuid, p_name text, p_phone text, p_headcount integer,
  p_boarding_point text, p_note text, p_marketing_consent boolean DEFAULT false
) RETURNS public.reservations
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE v_res public.reservations;
BEGIN
  v_res := public.create_reservation(p_tour_id, p_name, p_phone, p_headcount, p_boarding_point, p_note);
  UPDATE public.reservations
     SET marketing_consent = coalesce(p_marketing_consent, false),
         marketing_consent_at = CASE WHEN coalesce(p_marketing_consent, false) THEN now() ELSE NULL END
   WHERE id = v_res.id
   RETURNING * INTO v_res;
  RETURN v_res;
END;
$$;
REVOKE ALL ON FUNCTION public.create_reservation_with_marketing(uuid, text, text, integer, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_reservation_with_marketing(uuid, text, text, integer, text, text, boolean) TO service_role;
CREATE OR REPLACE FUNCTION public.admin_save_tour_content(
  p_title text,
  p_gallery text[],
  p_summary text,
  p_theme text,
  p_region text,
  p_stops jsonb,
  p_included text[],
  p_excluded text[],
  p_dismissal_place text,
  p_dismissal_time text
)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_ids uuid[];
  v_gallery text[] := coalesce(p_gallery, '{}');
  v_stops jsonb := coalesce(p_stops, '[]'::jsonb);
BEGIN
  IF cardinality(v_gallery) < 1 OR EXISTS (SELECT 1 FROM unnest(v_gallery) g WHERE coalesce(btrim(g), '') = '') THEN
    RAISE EXCEPTION 'GALLERY_REQUIRED';
  END IF;
  IF coalesce(btrim(p_theme), '') = '' OR coalesce(btrim(p_region), '') = '' THEN
    RAISE EXCEPTION 'THEME_REGION_REQUIRED';
  END IF;
  IF jsonb_typeof(v_stops) <> 'array' THEN
    RAISE EXCEPTION 'INVALID_STOPS';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_stops) s WHERE coalesce(btrim(s->>'place'), '') = '') THEN
    RAISE EXCEPTION 'STOP_PLACE_REQUIRED';
  END IF;

  -- 같은 제목의 회차 중 종료·취소가 아닌 회차만 대상이며, 저장 중 변경을 막기 위해 잠급니다.
  SELECT array_agg(id) INTO v_ids FROM (
    SELECT id FROM public.tours
     WHERE title = p_title AND status NOT IN ('finished', 'cancelled')
     ORDER BY id
     FOR UPDATE
  ) t;
  IF v_ids IS NULL THEN
    RAISE EXCEPTION 'NO_TARGET_TOURS';
  END IF;

  UPDATE public.tours SET
    gallery = v_gallery,
    cover_image = v_gallery[1],
    summary = coalesce(p_summary, ''),
    theme = btrim(p_theme),
    region = btrim(p_region),
    included = coalesce(p_included, '{}'),
    excluded = coalesce(p_excluded, '{}'),
    dismissal_place = coalesce(p_dismissal_place, ''),
    dismissal_time = coalesce(p_dismissal_time, '')
  WHERE id = ANY(v_ids);

  DELETE FROM public.tour_stops WHERE tour_id = ANY(v_ids);

  INSERT INTO public.tour_stops (tour_id, sort_order, place, start_time, end_time, description, tags)
  SELECT tid, (s.ord - 1)::int,
         btrim(s.elem->>'place'),
         coalesce(s.elem->>'start_time', ''),
         coalesce(s.elem->>'end_time', ''),
         coalesce(s.elem->>'description', ''),
         coalesce(
           (SELECT array_agg(tag) FROM jsonb_array_elements_text(
              CASE WHEN jsonb_typeof(s.elem->'tags') = 'array' THEN s.elem->'tags' ELSE '[]'::jsonb END
            ) tag),
           '{}'::text[]
         )
    FROM unnest(v_ids) tid
    CROSS JOIN jsonb_array_elements(v_stops) WITH ORDINALITY AS s(elem, ord);

  RETURN cardinality(v_ids);
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_save_tour_content(text, text[], text, text, text, jsonb, text[], text[], text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_tour_content(text, text[], text, text, text, jsonb, text[], text[], text, text) TO service_role;
CREATE OR REPLACE FUNCTION public.generate_reservation_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  alphabet CONSTANT TEXT := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_bytes bytea;
  v_number TEXT;
  i int;
BEGIN
  LOOP
    -- pgcrypto의 암호학적 난수 8바이트를 문자 집합에 대응시킵니다.
    v_bytes := extensions.gen_random_bytes(8);
    v_number := 'NB';
    FOR i IN 0..7 LOOP
      v_number := v_number || substr(alphabet, (get_byte(v_bytes, i) % length(alphabet)) + 1, 1);
    END LOOP;
    -- 이미 있는 번호와 겹치면 다시 생성합니다.
    IF NOT EXISTS (SELECT 1 FROM public.reservations WHERE reservation_number = v_number) THEN
      RETURN v_number;
    END IF;
  END LOOP;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.generate_reservation_number() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_reservation_number() TO service_role;
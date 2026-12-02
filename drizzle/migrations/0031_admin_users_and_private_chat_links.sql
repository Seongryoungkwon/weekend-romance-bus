CREATE TABLE public.admin_users (
  email text PRIMARY KEY CHECK (email = lower(btrim(email)) AND email <> ''),
  user_id uuid UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.admin_users FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.admin_users TO service_role;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.admin_users IS 'Admin allow-list. Service-role only: no policies on purpose.';
INSERT INTO public.admin_users (email) VALUES ('seongryoung@gmail.com');

CREATE TABLE public.tour_chat_links (
  tour_id uuid PRIMARY KEY REFERENCES public.tours(id) ON DELETE CASCADE,
  url text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.tour_chat_links FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.tour_chat_links TO service_role;
ALTER TABLE public.tour_chat_links ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.tour_chat_links IS 'Per-tour open chat URL. Service-role only: shown to paid, verified bookers by server functions.';

INSERT INTO public.tour_chat_links (tour_id, url)
SELECT id, btrim(open_chat_url) FROM public.tours WHERE btrim(open_chat_url) <> '';

CREATE OR REPLACE FUNCTION public.trg_hide_open_chat_url()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF btrim(coalesce(NEW.open_chat_url, '')) <> '' THEN
    IF TG_OP = 'UPDATE' THEN
      INSERT INTO public.tour_chat_links (tour_id, url)
      VALUES (NEW.id, btrim(NEW.open_chat_url))
      ON CONFLICT (tour_id) DO UPDATE SET url = EXCLUDED.url, updated_at = now();
    END IF;
    NEW.open_chat_url := '';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.trg_hide_open_chat_url() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER hide_open_chat_url
BEFORE INSERT OR UPDATE OF open_chat_url ON public.tours
FOR EACH ROW EXECUTE FUNCTION public.trg_hide_open_chat_url();

UPDATE public.tours SET open_chat_url = '' WHERE open_chat_url <> '';
COMMENT ON COLUMN public.tours.open_chat_url IS 'DEPRECATED: always empty; replaced by tour_chat_links.url (service-role only)';
CREATE TABLE public.user_card_history (
  user_id uuid NOT NULL,
  player_id text NOT NULL REFERENCES public.player_pool(id),
  total integer NOT NULL DEFAULT 1,
  first_at timestamptz NOT NULL DEFAULT now(),
  last_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, player_id)
);
GRANT SELECT ON public.user_card_history TO authenticated;
GRANT ALL ON public.user_card_history TO service_role;
ALTER TABLE public.user_card_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own card history read" ON public.user_card_history FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.tg_track_card_history() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.player_id IS NOT DISTINCT FROM OLD.player_id THEN RETURN NEW; END IF;
  INSERT INTO public.user_card_history(user_id, player_id, total, first_at, last_at)
  VALUES (NEW.user_id, NEW.player_id, 1, now(), now())
  ON CONFLICT (user_id, player_id) DO UPDATE
    SET total = public.user_card_history.total + 1, last_at = now();
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_track_card_history() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER track_card_history AFTER INSERT OR UPDATE OF player_id ON public.user_players
FOR EACH ROW EXECUTE FUNCTION public.tg_track_card_history();

-- Reconstrucción desde el día 1:
-- copias actuales + copias gastadas tras el paso a uso único (1 aparición congelada = 1 copia)
-- + copias gastadas antes (3 usos por copia), sin contar dos veces las que seguían vivas en la copia del 21-10.
WITH snap AS (SELECT min(created_at) AS at FROM public.inventory_usage_backup),
cur AS (SELECT user_id, player_id, count(*) n, min(obtained_at) f, max(obtained_at) l FROM public.user_players GROUP BY 1,2),
fz AS (
  SELECT f.user_id, f.player_id,
    count(*) FILTER (WHERE f.created_at > (SELECT at FROM snap)) post,
    count(*) FILTER (WHERE f.created_at <= (SELECT at FROM snap)) pre,
    min(f.created_at) f, max(f.created_at) l
  FROM public.jornada_alineaciones_congeladas f WHERE f.player_id IS NOT NULL GROUP BY 1,2),
bk AS (
  SELECT b.user_id, e->>'player_id' player_id,
    count(*) FILTER (WHERE (e->>'usos')::int > 0) used, count(*) n, min((e->>'obtained_at')::timestamptz) f
  FROM public.inventory_usage_backup b, jsonb_array_elements(b.inventory) e GROUP BY 1,2),
k AS (SELECT user_id, player_id FROM cur UNION SELECT user_id, player_id FROM fz UNION SELECT user_id, player_id FROM bk)
INSERT INTO public.user_card_history(user_id, player_id, total, first_at, last_at)
SELECT k.user_id, k.player_id,
  GREATEST(1, COALESCE(cur.n,0) + COALESCE(fz.post,0) + GREATEST(0, ceil(COALESCE(fz.pre,0)/3.0)::int - COALESCE(bk.used,0)),
           COALESCE(bk.n,0)),
  LEAST(COALESCE(cur.f,'infinity'), COALESCE(fz.f,'infinity'), COALESCE(bk.f,'infinity')),
  GREATEST(COALESCE(cur.l,'-infinity'), COALESCE(fz.l,'-infinity'))
FROM k
JOIN public.player_pool pp ON pp.id = k.player_id
LEFT JOIN cur ON cur.user_id=k.user_id AND cur.player_id=k.player_id
LEFT JOIN fz ON fz.user_id=k.user_id AND fz.player_id=k.player_id
LEFT JOIN bk ON bk.user_id=k.user_id AND bk.player_id=k.player_id
ON CONFLICT DO NOTHING;
ALTER TABLE public.profiles ADD COLUMN banner text;
COMMENT ON COLUMN public.profiles.banner IS 'Id del logro cuyo banner lleva puesto el usuario (null = sin banner)';

CREATE FUNCTION private.user_logros(_uid uuid)
RETURNS TABLE(id text, progreso integer, meta integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH jor AS (
    SELECT count(DISTINCT x.jornada_id)::int AS n FROM (
      SELECT l.jornada_id FROM public.lineups l
      WHERE l.user_id = _uid
        AND num_nonnulls(l.portero, l.extremo_izq, l.extremo_der, l.lateral_izq, l.lateral_der, l.central, l.pivote, l.entrenador) > 0
      UNION
      SELECT f.jornada_id FROM public.jornada_alineaciones_congeladas f
      WHERE f.user_id = _uid AND f.player_id IS NOT NULL
    ) x
  ), car AS (
    SELECT count(*)::int AS n, (count(*) FILTER (WHERE pp.rareza = 'legendario'))::int AS leg
    FROM public.user_card_history h JOIN public.player_pool pp ON pp.id = h.player_id
    WHERE h.user_id = _uid
  ), mis AS (
    SELECT count(*)::int AS n FROM public.user_misiones m WHERE m.user_id = _uid
  ), win AS (
    SELECT count(*)::int AS n FROM (
      SELECT r.user_id, r.puntos, rank() OVER (PARTITION BY r.jornada ORDER BY r.puntos DESC) AS rk
      FROM private.user_ranking_by_jornada() r
      JOIN public.jornadas j ON j.numero = r.jornada AND j.season_id = private.active_season_id()
      WHERE j.is_locked AND NOT j.is_active AND lower(COALESCE(r.username, '')) <> 'lovable'
    ) w WHERE w.user_id = _uid AND w.rk = 1 AND w.puntos > 0
  )
  SELECT v.id, LEAST(v.p, v.m), v.m
  FROM jor, car, mis, win, LATERAL (VALUES
    ('primera_alineacion', jor.n, 1),
    ('jornadas_5', jor.n, 5),
    ('jornadas_10', jor.n, 10),
    ('ganar_jornada', win.n, 1),
    ('cartas_50', car.n, 50),
    ('cartas_100', car.n, 100),
    ('legendaria', car.leg, 1),
    ('misiones_10', mis.n, 10),
    ('misiones_25', mis.n, 25)
  ) AS v(id, p, m);
$$;
REVOKE ALL ON FUNCTION private.user_logros(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.user_logros(uuid) TO authenticated, service_role;

CREATE FUNCTION public.my_logros()
RETURNS TABLE(id text, progreso integer, meta integer)
LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT * FROM private.user_logros(auth.uid()) $$;
REVOKE ALL ON FUNCTION public.my_logros() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_logros() TO authenticated, service_role;

-- Solo se puede llevar el banner de un logro desbloqueado, se cambie por donde se cambie.
CREATE FUNCTION public.tg_profile_banner() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.banner IS NOT NULL AND NEW.banner IS DISTINCT FROM OLD.banner
     AND NOT EXISTS (SELECT 1 FROM private.user_logros(NEW.id) l WHERE l.id = NEW.banner AND l.progreso >= l.meta) THEN
    RAISE EXCEPTION 'Logro no desbloqueado';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.tg_profile_banner() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER profiles_banner_unlocked BEFORE UPDATE OF banner ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.tg_profile_banner();

CREATE FUNCTION private.set_banner(_id text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $$
  UPDATE public.profiles SET banner = _id WHERE id = auth.uid();
$$;
REVOKE ALL ON FUNCTION private.set_banner(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.set_banner(text) TO authenticated, service_role;

CREATE FUNCTION public.set_banner(_id text DEFAULT NULL) RETURNS void
LANGUAGE sql SET search_path TO 'public' AS $$ SELECT private.set_banner(_id) $$;
REVOKE ALL ON FUNCTION public.set_banner(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_banner(text) TO authenticated, service_role;

CREATE FUNCTION private.user_banners()
RETURNS TABLE(user_id uuid, banner text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.id, p.banner FROM public.profiles p
  WHERE p.banner IS NOT NULL AND lower(COALESCE(p.username, '')) <> 'lovable';
$$;
REVOKE ALL ON FUNCTION private.user_banners() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.user_banners() TO anon, authenticated, service_role;

CREATE FUNCTION public.user_banners()
RETURNS TABLE(user_id uuid, banner text)
LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT * FROM private.user_banners() $$;
REVOKE ALL ON FUNCTION public.user_banners() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.user_banners() TO anon, authenticated, service_role;

CREATE POLICY "Banners lectura publica" ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'player-card-images' AND (storage.foldername(name))[1] = 'banners');
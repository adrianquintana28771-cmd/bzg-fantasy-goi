CREATE TABLE public.logros (
  id text PRIMARY KEY,
  tipo text NOT NULL,
  meta integer NOT NULL DEFAULT 1,
  team_id uuid REFERENCES public.club_teams(id) ON DELETE SET NULL,
  titulo_eu text NOT NULL,
  titulo_es text NOT NULL,
  descripcion_eu text NOT NULL DEFAULT '',
  descripcion_es text NOT NULL DEFAULT '',
  orden integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT logros_tipo_check CHECK (tipo IN ('debut','racha','fiel','vuelta','cantera','mixto','ojeador','puntos','top10','equipo','club')),
  CONSTRAINT logros_meta_check CHECK (meta > 0)
);
CREATE INDEX logros_team_id_idx ON public.logros (team_id);
GRANT SELECT ON public.logros TO authenticated;
GRANT ALL ON public.logros TO service_role;
ALTER TABLE public.logros ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Logros lectura" ON public.logros FOR SELECT TO authenticated USING (true);

CREATE TABLE public.user_logros (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  logro_id text NOT NULL REFERENCES public.logros(id) ON DELETE CASCADE,
  conseguido_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, logro_id)
);
CREATE INDEX user_logros_logro_id_idx ON public.user_logros (logro_id);
GRANT SELECT ON public.user_logros TO authenticated;
GRANT ALL ON public.user_logros TO service_role;
ALTER TABLE public.user_logros ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Logros propios" ON public.user_logros FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

INSERT INTO public.logros (id, tipo, meta, team_id, titulo_eu, titulo_es, descripcion_eu, descripcion_es, orden) VALUES
('debut','debut',1,NULL,'Debuta','Debut','Gorde zure lehen lerrokadura (jardunaldi hori ixtean ematen da).','Guarda tu primera alineación (se concede cuando esa jornada cierra).',1),
('racha_1','racha',3,NULL,'Bolada onean I','En racha I','Lerrokatu 3 jardunaldi jarraian.','Alinea 3 jornadas seguidas.',2),
('racha_2','racha',5,NULL,'Bolada onean II','En racha II','Lerrokatu 5 jardunaldi jarraian.','Alinea 5 jornadas seguidas.',3),
('racha_3','racha',10,NULL,'Bolada onean III','En racha III','Lerrokatu 10 jardunaldi jarraian.','Alinea 10 jornadas seguidas.',4),
('fiel_1','fiel',5,NULL,'Klubari leial I','Fiel al club I','Lerrokatu 5 jardunalditan; ez dute jarraian izan behar.','Alinea en 5 jornadas; no hace falta que sean seguidas.',5),
('fiel_2','fiel',10,NULL,'Klubari leial II','Fiel al club II','Lerrokatu 10 jardunalditan; ez dute jarraian izan behar.','Alinea en 10 jornadas; no hace falta que sean seguidas.',6),
('fiel_3','fiel',15,NULL,'Klubari leial III','Fiel al club III','Lerrokatu 15 jardunalditan; ez dute jarraian izan behar.','Alinea en 15 jornadas; no hace falta que sean seguidas.',7),
('vuelta','vuelta',1,NULL,'Kantxara itzuli','De vuelta a la pista','Lerrokatu berriro 3 jardunaldi edo gehiago jarraian lerrokatu gabe egon ondoren.','Vuelve a alinear después de 3 o más jornadas seguidas sin alinear.',8),
('cantera','cantera',3,NULL,'Harrobia','Cantera','Jardunaldi berean, lerrokatu gutxienez kadete, jubenil eta senior mailako pertsona bana.','En una misma jornada, alinea al menos una persona de Cadete, una de Juvenil y una de Senior.',9),
('mixto','mixto',2,NULL,'Talde mistoa','Equipo mixto','Jardunaldi berean, lerrokatu gutxienez gizonezko jokalari bat eta emakumezko jokalari bat.','En una misma jornada, alinea al menos un jugador y una jugadora.',10),
('ojeador_1','ojeador',30,NULL,'Behatzailea I','Ojeador I','Lerrokatu guztira 30 pertsona desberdin.','Alinea a 30 personas distintas en total.',11),
('ojeador_2','ojeador',60,NULL,'Behatzailea II','Ojeador II','Lerrokatu guztira 60 pertsona desberdin.','Alinea a 60 personas distintas en total.',12),
('ojeador_3','ojeador',90,NULL,'Behatzailea III','Ojeador III','Lerrokatu guztira 90 pertsona desberdin.','Alinea a 90 personas distintas en total.',13),
('sumando_1','puntos',400,NULL,'Batzen I','Sumando I','Iritsi 400 puntu metatura.','Llega a 400 puntos acumulados.',14),
('sumando_2','puntos',1000,NULL,'Batzen II','Sumando II','Iritsi 1.000 puntu metatura.','Llega a 1.000 puntos acumulados.',15),
('sumando_3','puntos',4000,NULL,'Batzen III','Sumando III','Iritsi 4.000 puntu metatura.','Llega a 4.000 puntos acumulados.',16),
('sumando_4','puntos',10000,NULL,'Batzen IV','Sumando IV','Iritsi 10.000 puntu metatura.','Llega a 10.000 puntos acumulados.',17),
('top_1','top10',1,NULL,'Top-eko ohikoa I','Habitual del top I','Sailkatu behin jardunaldi bateko puntuen top 10ean.','Queda 1 vez en el top 10 de puntos de una jornada.',18),
('top_2','top10',3,NULL,'Top-eko ohikoa II','Habitual del top II','Sailkatu 3 aldiz jardunaldi bateko puntuen top 10ean.','Queda 3 veces en el top 10 de puntos de una jornada.',19),
('top_3','top10',5,NULL,'Top-eko ohikoa III','Habitual del top III','Sailkatu 5 aldiz jardunaldi bateko puntuen top 10ean.','Queda 5 veces en el top 10 de puntos de una jornada.',20),
('equipo_senior_m','equipo',1,'61d811d0-6cc3-4116-94c0-7e37d7aac208','Senior Maskulinoa osorik','Senior Masculino al completo','Lerrokatu Senior Maskulinoko jokalari guztiak denboraldian zehar.','Alinea a todos los jugadores del Senior Masculino durante la temporada.',21),
('equipo_senior_f','equipo',1,'daaed2e1-ac36-44c0-a87c-5ebf7778f5e4','Senior Femeninoa osorik','Senior Femenino al completo','Lerrokatu Senior Femeninoko jokalari guztiak denboraldian zehar.','Alinea a todas las jugadoras del Senior Femenino durante la temporada.',22),
('equipo_juvenil_m','equipo',1,'fe46dc49-92e8-4885-983b-1b3c62c2e0a3','Jubenil Maskulinoa osorik','Juvenil Masculino al completo','Lerrokatu Jubenil Maskulinoko jokalari guztiak denboraldian zehar.','Alinea a todos los jugadores del Juvenil Masculino durante la temporada.',23),
('equipo_juvenil_f','equipo',1,'607ceb89-3980-425c-8f3b-e3d9d2e2cb6c','Jubenil Femeninoa osorik','Juvenil Femenino al completo','Lerrokatu Jubenil Femeninoko jokalari guztiak denboraldian zehar.','Alinea a todas las jugadoras del Juvenil Femenino durante la temporada.',24),
('equipo_cadete_m','equipo',1,'4a1b7ed9-13af-4fbd-b142-fbf6da6037a1','Kadete Maskulinoa osorik','Cadete Masculino al completo','Lerrokatu Kadete Maskulinoko jokalari guztiak denboraldian zehar.','Alinea a todos los jugadores del Cadete Masculino durante la temporada.',25),
('equipo_cadete_f_berde','equipo',1,'3dae4f92-37e4-4a5e-ba0e-407597731a07','Kadete Femeninoa Berde osorik','Cadete Femenino Berde al completo','Lerrokatu Kadete Femenino Berdeko jokalari guztiak denboraldian zehar.','Alinea a todas las jugadoras del Cadete Femenino Berde durante la temporada.',26),
('equipo_cadete_f_gorri','equipo',1,'1b3f9148-468c-4e19-8949-a8f6a806c5df','Kadete Femeninoa Gorri osorik','Cadete Femenino Gorri al completo','Lerrokatu Kadete Femenino Gorriko jokalari guztiak denboraldian zehar.','Alinea a todas las jugadoras del Cadete Femenino Gorri durante la temporada.',27),
('club','club',1,NULL,'Klub osoa','Todo el club','Lortu taldeetako lorpen guztiak.','Consigue todos los logros de equipo.',28);

-- Progreso de cada logro para cada usuario, solo con alineaciones ya cerradas.
CREATE FUNCTION private.logros_progreso(_uid uuid DEFAULT NULL)
RETURNS TABLE(user_id uuid, logro_id text, tipo text, progreso integer, meta integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH jl AS (
    SELECT j.id, j.numero, j.season_id, (NOT j.is_active) AS definitiva,
           (row_number() OVER (ORDER BY s.created_at, s.id, j.numero))::int AS ord
    FROM public.jornadas j JOIN public.club_seasons s ON s.id = j.season_id
    WHERE j.is_locked
  ), al AS MATERIALIZED (
    SELECT e.user_id, jl.id AS jornada_id, jl.ord, jl.numero, jl.season_id, jl.definitiva, e.player_id,
           pp.club_player_id, pp.rareza, t.categoria, t.sexo,
           COALESCE(cp.es_entrenador, pp.posicion = 'entrenador') AS coach
    FROM public.effective_lineup_players() e
    JOIN jl ON jl.id = e.jornada_id
    JOIN public.player_pool pp ON pp.id = e.player_id
    LEFT JOIN public.club_players cp ON cp.id = pp.club_player_id
    LEFT JOIN public.club_teams t ON t.id::text = pp.team_id
  ), uj AS (
    SELECT DISTINCT a.user_id, a.ord FROM al a
  ), isl AS (
    SELECT u.user_id, u.ord - row_number() OVER (PARTITION BY u.user_id ORDER BY u.ord) AS g FROM uj u
  ), racha AS (
    SELECT x.user_id, max(x.c)::int AS n FROM (SELECT i.user_id, count(*) AS c FROM isl i GROUP BY i.user_id, i.g) x GROUP BY x.user_id
  ), fiel AS (
    SELECT u.user_id, count(*)::int AS n FROM uj u GROUP BY u.user_id
  ), vuelta AS (
    SELECT x.user_id, count(*)::int AS n
    FROM (SELECT u.user_id, u.ord - lag(u.ord) OVER (PARTITION BY u.user_id ORDER BY u.ord) AS d FROM uj u) x
    WHERE x.d >= 4 GROUP BY x.user_id
  ), pj AS (
    SELECT a.user_id, a.jornada_id, count(DISTINCT a.categoria)::int AS cats,
           COALESCE(bool_or(a.sexo = 'masculino' AND NOT a.coach), false)::int
           + COALESCE(bool_or(a.sexo = 'femenino' AND NOT a.coach), false)::int AS sexos
    FROM al a GROUP BY a.user_id, a.jornada_id
  ), mx AS (
    SELECT pj.user_id, max(pj.cats) AS cats, max(pj.sexos) AS sexos FROM pj GROUP BY pj.user_id
  ), oj AS (
    SELECT a.user_id, count(DISTINCT a.club_player_id)::int AS n FROM al a GROUP BY a.user_id
  ), pts AS (
    SELECT a.user_id, a.jornada_id,
           ROUND(COALESCE(SUM(s.puntos * CASE a.rareza WHEN 'raro' THEN 1.3 WHEN 'legendario' THEN 1.5 WHEN 'legacy' THEN 2 ELSE 1 END), 0), 2) AS p
    FROM al a
    LEFT JOIN public.player_jornada_stats s ON s.player_id = a.player_id AND s.jornada_numero = a.numero
    WHERE a.definitiva
    GROUP BY a.user_id, a.jornada_id
  ), tot AS (
    SELECT pts.user_id, GREATEST(floor(sum(pts.p)), 0)::int AS n FROM pts GROUP BY pts.user_id
  ), rk AS (
    SELECT pts.user_id, rank() OVER (PARTITION BY pts.jornada_id ORDER BY pts.p DESC) AS r
    FROM pts JOIN public.profiles p ON p.id = pts.user_id
    WHERE lower(COALESCE(p.username, '')) <> 'lovable'
      AND NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id AND ur.role IN ('admin','manager','super_admin','admin_misiones'))
  ), top AS (
    SELECT rk.user_id, count(*)::int AS n FROM rk WHERE rk.r <= 10 GROUP BY rk.user_id
  ), ros AS (
    SELECT l.id AS logro_id, t.season_id, ct.player_id
    FROM public.logros l
    JOIN public.club_teams t ON t.id = l.team_id
    JOIN public.club_player_teams ct ON ct.team_id = t.id AND NOT ct.baja
    JOIN public.club_players cp ON cp.id = ct.player_id AND cp.activo AND NOT cp.es_entrenador
    WHERE l.tipo = 'equipo'
  ), rosn AS (
    SELECT r.logro_id, count(*)::int AS n FROM ros r GROUP BY r.logro_id
  ), eq AS (
    SELECT a.user_id, r.logro_id, count(DISTINCT r.player_id)::int AS n
    FROM ros r JOIN al a ON a.club_player_id = r.player_id AND a.season_id = r.season_id
    GROUP BY a.user_id, r.logro_id
  ), club AS (
    SELECT ul.user_id, count(*)::int AS n
    FROM public.user_logros ul JOIN public.logros l ON l.id = ul.logro_id AND l.tipo = 'equipo'
    GROUP BY ul.user_id
  )
  SELECT p.id, l.id, l.tipo,
    COALESCE(CASE l.tipo
      WHEN 'debut' THEN fiel.n WHEN 'fiel' THEN fiel.n WHEN 'racha' THEN racha.n WHEN 'vuelta' THEN vuelta.n
      WHEN 'cantera' THEN mx.cats WHEN 'mixto' THEN mx.sexos WHEN 'ojeador' THEN oj.n
      WHEN 'puntos' THEN tot.n WHEN 'top10' THEN top.n WHEN 'equipo' THEN eq.n WHEN 'club' THEN club.n END, 0)::int,
    (CASE l.tipo
      WHEN 'debut' THEN 1 WHEN 'vuelta' THEN 1 WHEN 'cantera' THEN 3 WHEN 'mixto' THEN 2
      WHEN 'equipo' THEN COALESCE(rosn.n, 0)
      WHEN 'club' THEN (SELECT count(*) FROM public.logros l2 WHERE l2.tipo = 'equipo')
      ELSE l.meta END)::int
  FROM public.profiles p
  CROSS JOIN public.logros l
  LEFT JOIN fiel ON fiel.user_id = p.id
  LEFT JOIN racha ON racha.user_id = p.id
  LEFT JOIN vuelta ON vuelta.user_id = p.id
  LEFT JOIN mx ON mx.user_id = p.id
  LEFT JOIN oj ON oj.user_id = p.id
  LEFT JOIN tot ON tot.user_id = p.id
  LEFT JOIN top ON top.user_id = p.id
  LEFT JOIN rosn ON rosn.logro_id = l.id
  LEFT JOIN eq ON eq.user_id = p.id AND eq.logro_id = l.id
  LEFT JOIN club ON club.user_id = p.id
  WHERE _uid IS NULL OR p.id = _uid;
$$;
REVOKE ALL ON FUNCTION private.logros_progreso(uuid) FROM PUBLIC, anon, authenticated;

-- Concede los logros nuevos sin duplicar; solo los de puntos y top 10 se retiran si una corrección los deja sin cumplir.
CREATE FUNCTION private.sync_logros(_uid uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.user_logros (user_id, logro_id)
  SELECT g.user_id, g.logro_id FROM private.logros_progreso(_uid) g
  WHERE g.tipo <> 'club' AND g.meta > 0 AND g.progreso >= g.meta
  ON CONFLICT DO NOTHING;

  DELETE FROM public.user_logros ul
  USING private.logros_progreso(_uid) g
  WHERE g.user_id = ul.user_id AND g.logro_id = ul.logro_id
    AND g.tipo IN ('puntos','top10') AND g.progreso < g.meta;

  INSERT INTO public.user_logros (user_id, logro_id)
  SELECT g.user_id, g.logro_id FROM private.logros_progreso(_uid) g
  WHERE g.tipo = 'club' AND g.meta > 0 AND g.progreso >= g.meta
  ON CONFLICT DO NOTHING;

  UPDATE public.profiles p SET banner = NULL
  WHERE p.banner IS NOT NULL AND (_uid IS NULL OR p.id = _uid)
    AND NOT EXISTS (SELECT 1 FROM public.user_logros ul WHERE ul.user_id = p.id AND ul.logro_id = p.banner);
END $$;
REVOKE ALL ON FUNCTION private.sync_logros(uuid) FROM PUBLIC, anon, authenticated;

-- Al cerrar alineaciones o actas se conceden los logros; un fallo aquí nunca impide cerrar la jornada.
CREATE FUNCTION private.tg_sync_logros() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  BEGIN
    PERFORM private.sync_logros();
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'sync_logros: %', SQLERRM;
  END;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION private.tg_sync_logros() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER jornadas_sync_logros AFTER UPDATE OF is_locked, is_active ON public.jornadas
  FOR EACH ROW WHEN (NEW.is_locked AND (OLD.is_locked IS DISTINCT FROM NEW.is_locked OR OLD.is_active IS DISTINCT FROM NEW.is_active))
  EXECUTE FUNCTION private.tg_sync_logros();

-- El banner solo se puede poner con el logro ya guardado como conseguido.
CREATE OR REPLACE FUNCTION public.tg_profile_banner() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.banner IS NOT NULL AND NEW.banner IS DISTINCT FROM OLD.banner
     AND NOT EXISTS (SELECT 1 FROM public.user_logros ul WHERE ul.user_id = NEW.id AND ul.logro_id = NEW.banner) THEN
    RAISE EXCEPTION 'Logro no desbloqueado';
  END IF;
  RETURN NEW;
END $$;

DROP FUNCTION public.my_logros();
DROP FUNCTION private.user_logros(uuid);

CREATE FUNCTION private.my_logros()
RETURNS TABLE(id text, progreso integer, meta integer, conseguido boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'permiso denegado'; END IF;
  PERFORM private.sync_logros(uid);
  RETURN QUERY
    SELECT g.logro_id, LEAST(g.progreso, g.meta), g.meta,
           EXISTS (SELECT 1 FROM public.user_logros ul WHERE ul.user_id = uid AND ul.logro_id = g.logro_id)
    FROM private.logros_progreso(uid) g;
END $$;
REVOKE ALL ON FUNCTION private.my_logros() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.my_logros() TO authenticated, service_role;

CREATE FUNCTION public.my_logros()
RETURNS TABLE(id text, progreso integer, meta integer, conseguido boolean)
LANGUAGE sql SET search_path TO 'public' AS $$ SELECT * FROM private.my_logros() $$;
REVOKE ALL ON FUNCTION public.my_logros() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_logros() TO authenticated, service_role;

-- Gestión desde Admin: solo Super Admin.
CREATE FUNCTION private.admin_save_logro(_tipo text, _meta integer, _team_id uuid, _titulo_eu text, _titulo_es text, _descripcion_eu text, _descripcion_es text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE nuevo text := 'l_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10);
BEGIN
  IF NOT private.has_role(auth.uid(), 'super_admin') THEN RAISE EXCEPTION 'permiso denegado'; END IF;
  IF btrim(COALESCE(_titulo_eu, '')) = '' OR btrim(COALESCE(_titulo_es, '')) = '' THEN RAISE EXCEPTION 'Falta el título'; END IF;
  IF _tipo = 'equipo' AND _team_id IS NULL THEN RAISE EXCEPTION 'Falta el equipo'; END IF;
  INSERT INTO public.logros (id, tipo, meta, team_id, titulo_eu, titulo_es, descripcion_eu, descripcion_es, orden)
  VALUES (nuevo, _tipo, GREATEST(COALESCE(_meta, 1), 1), CASE WHEN _tipo = 'equipo' THEN _team_id END,
          btrim(_titulo_eu), btrim(_titulo_es), btrim(COALESCE(_descripcion_eu, '')), btrim(COALESCE(_descripcion_es, '')),
          (SELECT COALESCE(max(orden), 0) + 1 FROM public.logros));
  PERFORM private.sync_logros();
  RETURN nuevo;
END $$;
REVOKE ALL ON FUNCTION private.admin_save_logro(text, integer, uuid, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.admin_save_logro(text, integer, uuid, text, text, text, text) TO authenticated, service_role;

CREATE FUNCTION public.admin_save_logro(_tipo text, _meta integer, _team_id uuid, _titulo_eu text, _titulo_es text, _descripcion_eu text, _descripcion_es text)
RETURNS text LANGUAGE sql SET search_path TO 'public' AS $$ SELECT private.admin_save_logro(_tipo, _meta, _team_id, _titulo_eu, _titulo_es, _descripcion_eu, _descripcion_es) $$;
REVOKE ALL ON FUNCTION public.admin_save_logro(text, integer, uuid, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_logro(text, integer, uuid, text, text, text, text) TO authenticated, service_role;

CREATE FUNCTION private.admin_delete_logro(_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT private.has_role(auth.uid(), 'super_admin') THEN RAISE EXCEPTION 'permiso denegado'; END IF;
  UPDATE public.profiles SET banner = NULL WHERE banner = _id;
  DELETE FROM public.logros WHERE id = _id;
END $$;
REVOKE ALL ON FUNCTION private.admin_delete_logro(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.admin_delete_logro(text) TO authenticated, service_role;

CREATE FUNCTION public.admin_delete_logro(_id text)
RETURNS void LANGUAGE sql SET search_path TO 'public' AS $$ SELECT private.admin_delete_logro(_id) $$;
REVOKE ALL ON FUNCTION public.admin_delete_logro(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_logro(text) TO authenticated, service_role;

-- Cálculo retroactivo con las jornadas ya disputadas.
SELECT private.sync_logros();
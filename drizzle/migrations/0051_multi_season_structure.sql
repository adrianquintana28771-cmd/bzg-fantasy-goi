-- Seasons
ALTER TABLE public.club_seasons ADD COLUMN IF NOT EXISTS estado text NOT NULL DEFAULT 'borrador';
ALTER TABLE public.club_seasons ADD COLUMN IF NOT EXISTS cerrada_at timestamptz;
UPDATE public.club_seasons SET nombre = '26/27', estado = 'activa' WHERE id = 'd92d5d86-6aef-49a8-9835-e662f4f8daac';
ALTER TABLE public.club_seasons ADD CONSTRAINT club_seasons_estado_chk CHECK (estado IN ('borrador','activa','cerrada'));
CREATE UNIQUE INDEX IF NOT EXISTS club_seasons_one_active ON public.club_seasons ((true)) WHERE is_active;
CREATE UNIQUE INDEX IF NOT EXISTS club_seasons_one_draft ON public.club_seasons ((true)) WHERE estado = 'borrador';

CREATE OR REPLACE FUNCTION private.active_season_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT id FROM public.club_seasons WHERE is_active LIMIT 1 $$;
GRANT EXECUTE ON FUNCTION private.active_season_id() TO anon, authenticated;

-- Jornadas per season
ALTER TABLE public.jornadas ADD COLUMN IF NOT EXISTS season_id uuid REFERENCES public.club_seasons(id);
UPDATE public.jornadas SET season_id = 'd92d5d86-6aef-49a8-9835-e662f4f8daac' WHERE season_id IS NULL;
ALTER TABLE public.jornadas DROP CONSTRAINT IF EXISTS jornadas_numero_key;
ALTER TABLE public.jornadas ADD CONSTRAINT jornadas_season_numero_key UNIQUE (season_id, numero);

-- Cards per season
ALTER TABLE public.player_pool ADD COLUMN IF NOT EXISTS season_id uuid REFERENCES public.club_seasons(id);
UPDATE public.player_pool SET season_id = 'd92d5d86-6aef-49a8-9835-e662f4f8daac' WHERE season_id IS NULL;
CREATE INDEX IF NOT EXISTS player_pool_season_idx ON public.player_pool(season_id);

CREATE OR REPLACE FUNCTION public.tg_default_season() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$ BEGIN IF NEW.season_id IS NULL THEN NEW.season_id := private.active_season_id(); END IF; RETURN NEW; END $$;
CREATE TRIGGER jornadas_default_season BEFORE INSERT ON public.jornadas FOR EACH ROW EXECUTE FUNCTION public.tg_default_season();
CREATE TRIGGER player_pool_default_season BEFORE INSERT ON public.player_pool FOR EACH ROW EXECUTE FUNCTION public.tg_default_season();

-- Inscriptions reuse club_player_teams (team already belongs to one season)
ALTER TABLE public.club_player_teams ADD COLUMN IF NOT EXISTS nombre_mostrado text;
ALTER TABLE public.club_player_teams ADD COLUMN IF NOT EXISTS foto_path text;
ALTER TABLE public.club_player_teams ADD COLUMN IF NOT EXISTS baja boolean NOT NULL DEFAULT false;

-- Packs: only active-season cards, never legacy
DO $$ DECLARE d text; BEGIN
  d := pg_get_functiondef('private.open_sobre(text)'::regprocedure);
  IF position('where coalesce(cp.activo, true);' IN d) = 0 THEN RAISE EXCEPTION 'open_sobre differs'; END IF;
  EXECUTE replace(d, 'where coalesce(cp.activo, true);',
    'where coalesce(cp.activo, true) and pp.season_id = private.active_season_id() and pp.rareza::text <> ''legacy'';');
END $$;

-- Next jornada stays inside its season
DO $$ DECLARE d text; BEGIN
  d := pg_get_functiondef('private.close_jornada(uuid)'::regprocedure);
  IF position('where numero = j.numero + 1;' IN d) = 0 THEN RAISE EXCEPTION 'close_jornada differs'; END IF;
  d := replace(d, 'where numero = j.numero + 1;', 'where numero = j.numero + 1 and season_id = j.season_id;');
  d := replace(d, 'insert into public.jornadas (numero, nombre, is_active, is_locked)
    values (j.numero + 1, ''Jornada '' || (j.numero + 1), true, false)', 'insert into public.jornadas (numero, nombre, is_active, is_locked, season_id)
    values (j.numero + 1, ''Jornada '' || (j.numero + 1), true, false, j.season_id)');
  EXECUTE d;
END $$;

-- Scoring maps actions only to the card of the match's season (same results today)
DO $$ DECLARE d text; BEGIN
  d := pg_get_functiondef('public.recalc_player_stats()'::regprocedure);
  IF position('pp.club_player_id=a.player_id' IN d) = 0 OR position('pp.club_player_id=mp.player_id' IN d) = 0 THEN RAISE EXCEPTION 'recalc differs'; END IF;
  d := replace(d, 'pp.club_player_id=a.player_id', 'pp.club_player_id=a.player_id and pp.season_id=m.season_id');
  d := replace(d, 'pp.club_player_id=mp.player_id', 'pp.club_player_id=mp.player_id and pp.season_id=(select m3.season_id from public.club_matches m3 where m3.id=g.match_id)');
  EXECUTE d;
END $$;

-- Player admin edits only touch the active season's cards and teams
DO $$ DECLARE d text; BEGIN
  d := pg_get_functiondef('public.admin_save_player(uuid,text,text,text,text,club_sexo,integer,integer,player_estado,boolean,boolean,uuid[],text[],text)'::regprocedure);
  IF position('delete from public.club_player_teams where player_id = pid and team_id <> all(_team_ids);' IN d) = 0 THEN RAISE EXCEPTION 'admin_save_player differs'; END IF;
  d := replace(d, 'delete from public.club_player_teams where player_id = pid and team_id <> all(_team_ids);',
    'delete from public.club_player_teams where player_id = pid and team_id <> all(_team_ids) and team_id in (select id from public.club_teams where season_id = private.active_season_id());');
  d := replace(d, 'update public.club_player_teams set dorsal = _dorsal where player_id = pid;',
    'update public.club_player_teams set dorsal = _dorsal where player_id = pid and team_id in (select id from public.club_teams where season_id = private.active_season_id());');
  d := replace(d, 'club_player_id = pid', 'club_player_id = pid and season_id = private.active_season_id()');
  EXECUTE d;
END $$;

-- Lineups only accept active-season cards
DO $$ DECLARE d text; BEGIN
  d := pg_get_functiondef('public.tg_validate_lineup()'::regprocedure);
  IF position('if not exists (select 1 from public.player_pool pp where pp.id = pid and pp.posicion::text = slot)' IN d) = 0 THEN RAISE EXCEPTION 'validate differs'; END IF;
  d := replace(d, 'if not exists (select 1 from public.player_pool pp where pp.id = pid and pp.posicion::text = slot)',
    'if exists (select 1 from public.player_pool pp where pp.id = pid and pp.season_id is distinct from private.active_season_id()) then
        raise exception ''carta de otra temporada'';
      end if;
      if not exists (select 1 from public.player_pool pp where pp.id = pid and pp.posicion::text = slot)');
  EXECUTE d;
END $$;

-- Rankings: active season only
CREATE OR REPLACE FUNCTION private.user_ranking()
 RETURNS TABLE(user_id uuid, username text, display_name text, puntos numeric, jornadas integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH sj AS (SELECT id FROM public.jornadas WHERE season_id = private.active_season_id()),
  lj AS (
    SELECT l.user_id, l.jornada_id FROM public.lineups l WHERE l.jornada_id IN (SELECT id FROM sj)
    UNION SELECT f.user_id, f.jornada_id FROM public.jornada_alineaciones_congeladas f WHERE f.jornada_id IN (SELECT id FROM sj)
  ), pts AS (
    SELECT e.user_id, SUM(s.puntos * CASE pp.rareza WHEN 'raro' THEN 1.3 WHEN 'legendario' THEN 1.5 ELSE 1 END) AS puntos
    FROM public.effective_lineup_players() e
    JOIN public.player_jornada_stats s ON s.jornada_numero = e.numero AND s.player_id = e.player_id
    JOIN public.player_pool pp ON pp.id = e.player_id
    WHERE e.jornada_id IN (SELECT id FROM sj)
    GROUP BY e.user_id
  )
  SELECT p.id, p.username, p.display_name,
    ROUND(COALESCE(MAX(pts.puntos), 0), 2) AS puntos,
    COUNT(DISTINCT lj.jornada_id)::integer
  FROM public.profiles p
  LEFT JOIN lj ON lj.user_id = p.id
  LEFT JOIN pts ON pts.user_id = p.id
  WHERE NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id AND ur.role IN ('admin','manager','super_admin','admin_misiones'))
  GROUP BY p.id, p.username, p.display_name
  ORDER BY puntos DESC;
$function$;

CREATE OR REPLACE FUNCTION private.user_ranking_by_jornada()
 RETURNS TABLE(user_id uuid, username text, display_name text, jornada integer, puntos numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH sj AS (SELECT id FROM public.jornadas WHERE season_id = private.active_season_id()),
  lj AS (
    SELECT l.user_id, l.jornada_id FROM public.lineups l WHERE l.jornada_id IN (SELECT id FROM sj)
    UNION SELECT f.user_id, f.jornada_id FROM public.jornada_alineaciones_congeladas f WHERE f.jornada_id IN (SELECT id FROM sj)
  ), pts AS (
    SELECT e.user_id, e.jornada_id,
      SUM(s.puntos * CASE pp.rareza WHEN 'raro' THEN 1.3 WHEN 'legendario' THEN 1.5 ELSE 1 END) AS puntos
    FROM public.effective_lineup_players() e
    JOIN public.player_jornada_stats s ON s.jornada_numero = e.numero AND s.player_id = e.player_id
    JOIN public.player_pool pp ON pp.id = e.player_id
    WHERE e.jornada_id IN (SELECT id FROM sj)
    GROUP BY e.user_id, e.jornada_id
  )
  SELECT p.id, p.username, p.display_name, j.numero, ROUND(COALESCE(pts.puntos, 0), 2)
  FROM public.profiles p
  JOIN lj ON lj.user_id = p.id
  JOIN public.jornadas j ON j.id = lj.jornada_id
  LEFT JOIN pts ON pts.user_id = p.id AND pts.jornada_id = lj.jornada_id
  WHERE NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id AND ur.role IN ('admin','manager','super_admin','admin_misiones'));
$function$;

CREATE OR REPLACE FUNCTION public.user_ranking_fichas()
 RETURNS TABLE(user_id uuid, jornada integer, fichas integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT e.user_id, e.numero, COUNT(*)::integer
  FROM public.effective_lineup_players() e
  JOIN public.profiles p ON p.id = e.user_id
  JOIN public.jornadas j ON j.id = e.jornada_id AND j.is_locked AND NOT j.is_active AND j.season_id = private.active_season_id()
  WHERE auth.uid() IS NOT NULL
    AND lower(COALESCE(p.username,'')) <> 'lovable'
    AND NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = e.user_id AND ur.role IN ('admin','manager','super_admin','admin_misiones'))
  GROUP BY e.user_id, e.numero
$function$;

-- Season management (super_admin only)
CREATE OR REPLACE FUNCTION public.season_status()
 RETURNS TABLE(active_id uuid, active_nombre text, active_estado text, ultima_jornada integer, ultima_cerrada boolean, can_close boolean, can_activate boolean, draft_id uuid, draft_nombre text)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE s record; d record; ult int; cerrada boolean; sa boolean := public.has_role(auth.uid(),'super_admin');
BEGIN
  SELECT * INTO s FROM public.club_seasons WHERE is_active LIMIT 1;
  SELECT * INTO d FROM public.club_seasons WHERE estado = 'borrador' LIMIT 1;
  SELECT max(m.jornada) INTO ult FROM public.club_matches m WHERE m.season_id = s.id AND lower(trim(m.rival)) <> 'descansa';
  SELECT coalesce(bool_and(j.is_locked AND NOT j.is_active), false) INTO cerrada FROM public.jornadas j WHERE j.season_id = s.id AND j.numero = ult;
  RETURN QUERY SELECT s.id, s.nombre, s.estado, ult, coalesce(cerrada,false),
    sa AND s.estado = 'activa' AND coalesce(cerrada,false),
    sa AND s.estado = 'cerrada' AND d.id IS NOT NULL AND extract(month FROM now() AT TIME ZONE 'Europe/Madrid') >= 8,
    CASE WHEN sa THEN d.id END, CASE WHEN sa THEN d.nombre END;
END $$;
REVOKE EXECUTE ON FUNCTION public.season_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.season_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_prepare_next_season(_nombre text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE act uuid := private.active_season_id(); nid uuid; t record; nt uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'super_admin') THEN RAISE EXCEPTION 'permiso denegado'; END IF;
  IF coalesce(trim(_nombre),'') = '' OR length(_nombre) > 20 THEN RAISE EXCEPTION 'nombre no válido'; END IF;
  IF EXISTS (SELECT 1 FROM public.club_seasons WHERE estado = 'borrador') THEN RAISE EXCEPTION 'Ya hay una temporada en preparación'; END IF;
  INSERT INTO public.club_seasons(nombre, is_active, estado) VALUES (trim(_nombre), false, 'borrador') RETURNING id INTO nid;
  FOR t IN SELECT * FROM public.club_teams WHERE season_id = act LOOP
    INSERT INTO public.club_teams(season_id, nombre, categoria, sexo) VALUES (nid, t.nombre, t.categoria, t.sexo) RETURNING id INTO nt;
    INSERT INTO public.club_player_teams(player_id, team_id, dorsal, nombre_mostrado, foto_path, baja)
      SELECT cpt.player_id, nt, cpt.dorsal, cpt.nombre_mostrado, cpt.foto_path, false
      FROM public.club_player_teams cpt JOIN public.club_players p ON p.id = cpt.player_id
      WHERE cpt.team_id = t.id AND NOT cpt.baja AND p.activo;
  END LOOP;
  RETURN nid;
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_inscription(_season_id uuid, _player_id uuid, _team_id uuid, _baja boolean, _nombre_mostrado text DEFAULT NULL)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE dors int;
BEGIN
  IF NOT public.has_role(auth.uid(),'super_admin') THEN RAISE EXCEPTION 'permiso denegado'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.club_seasons WHERE id = _season_id AND estado = 'borrador') THEN RAISE EXCEPTION 'Solo se edita la temporada en preparación'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.club_teams WHERE id = _team_id AND season_id = _season_id) THEN RAISE EXCEPTION 'equipo no válido'; END IF;
  SELECT coalesce(min(cpt.dorsal), (SELECT dorsal FROM public.club_players WHERE id = _player_id)) INTO dors
    FROM public.club_player_teams cpt JOIN public.club_teams t ON t.id = cpt.team_id WHERE cpt.player_id = _player_id AND t.season_id = _season_id;
  DELETE FROM public.club_player_teams WHERE player_id = _player_id AND team_id IN (SELECT id FROM public.club_teams WHERE season_id = _season_id);
  INSERT INTO public.club_player_teams(player_id, team_id, dorsal, nombre_mostrado, baja)
    VALUES (_player_id, _team_id, dors, nullif(trim(coalesce(_nombre_mostrado,'')),''), coalesce(_baja,false));
END $$;

CREATE OR REPLACE FUNCTION public.admin_close_season()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE st record;
BEGIN
  SELECT * INTO st FROM public.season_status();
  IF NOT coalesce(st.can_close,false) THEN RAISE EXCEPTION 'La temporada todavía no se puede cerrar'; END IF;
  UPDATE public.jornadas SET is_active = false WHERE season_id = st.active_id AND is_active AND NOT is_locked;
  UPDATE public.club_seasons SET estado = 'cerrada', cerrada_at = now() WHERE id = st.active_id;
END $$;

CREATE OR REPLACE FUNCTION public.admin_activate_season()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE st record; ins record; pos public.plantilla_posicion; base text; old_card text; r text; suf text;
BEGIN
  SELECT * INTO st FROM public.season_status();
  IF NOT coalesce(st.can_activate,false) THEN RAISE EXCEPTION 'La temporada siguiente todavía no se puede iniciar'; END IF;
  suf := substr(replace(st.draft_id::text,'-',''),1,8);
  FOR ins IN
    SELECT DISTINCT ON (cpt.player_id) cpt.player_id, cpt.team_id, coalesce(cpt.dorsal, p.dorsal) AS dorsal, p.nombre, p.apellido1, p.estado, p.es_entrenador
    FROM public.club_player_teams cpt JOIN public.club_teams t ON t.id = cpt.team_id JOIN public.club_players p ON p.id = cpt.player_id
    WHERE t.season_id = st.draft_id AND NOT cpt.baja AND p.activo
    ORDER BY cpt.player_id
  LOOP
    SELECT pp.id, pp.posicion INTO old_card, pos FROM public.player_pool pp
      WHERE pp.club_player_id = ins.player_id AND pp.rareza = 'normal' ORDER BY pp.created_at DESC LIMIT 1;
    IF ins.es_entrenador THEN pos := 'entrenador';
    ELSIF pos IS NULL THEN
      SELECT cpp.position_id::public.plantilla_posicion INTO pos FROM public.club_player_positions cpp
        WHERE cpp.player_id = ins.player_id AND cpp.position_id IN ('portero','extremo_izq','extremo_der','lateral_izq','lateral_der','central','pivote')
        ORDER BY cpp.es_principal DESC LIMIT 1;
      pos := coalesce(pos, 'central');
    END IF;
    base := 'p_' || replace(ins.player_id::text,'-','') || '_' || suf;
    FOREACH r IN ARRAY ARRAY['normal','raro','legendario'] LOOP
      INSERT INTO public.player_pool(id, nombre, apellido1, team_id, posicion, rating, rareza, dorsal, estado, club_player_id, season_id)
      VALUES (base || CASE r WHEN 'raro' THEN '-raro' WHEN 'legendario' THEN '-leg' ELSE '' END,
        trim(ins.nombre || ' ' || coalesce(ins.apellido1,'')), ins.apellido1, ins.team_id::text, pos, 0, r::public.card_rareza, ins.dorsal, ins.estado, ins.player_id, st.draft_id);
      INSERT INTO public.player_pool_positions(player_id, posicion, es_principal)
        SELECT base || CASE r WHEN 'raro' THEN '-raro' WHEN 'legendario' THEN '-leg' ELSE '' END, ppp.posicion, ppp.es_principal
        FROM public.player_pool_positions ppp WHERE ppp.player_id = old_card;
      IF NOT FOUND THEN
        INSERT INTO public.player_pool_positions(player_id, posicion, es_principal)
        VALUES (base || CASE r WHEN 'raro' THEN '-raro' WHEN 'legendario' THEN '-leg' ELSE '' END, pos, true);
      END IF;
    END LOOP;
  END LOOP;
  UPDATE public.club_seasons SET is_active = false WHERE id = st.active_id;
  UPDATE public.club_seasons SET is_active = true, estado = 'activa' WHERE id = st.draft_id;
  INSERT INTO public.jornadas(numero, nombre, is_active, is_locked, season_id) VALUES (1, 'Jornada 1', true, false, st.draft_id);
END $$;

REVOKE EXECUTE ON FUNCTION public.admin_prepare_next_season(text), public.admin_set_inscription(uuid,uuid,uuid,boolean,text), public.admin_close_season(), public.admin_activate_season() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_prepare_next_season(text), public.admin_set_inscription(uuid,uuid,uuid,boolean,text), public.admin_close_season(), public.admin_activate_season() TO authenticated;

-- Read-only history of closed seasons (public)
CREATE OR REPLACE FUNCTION public.season_list()
 RETURNS TABLE(id uuid, nombre text, estado text, is_active boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT id, nombre, estado, is_active FROM public.club_seasons WHERE estado <> 'borrador' ORDER BY created_at DESC $$;

CREATE OR REPLACE FUNCTION public.season_history(_season_id uuid)
 RETURNS TABLE(team_id uuid, team_nombre text, categoria public.club_categoria, sexo public.club_sexo, club_player_id uuid, nombre text, dorsal integer, es_entrenador boolean, jornada integer, puntos numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT t.id, t.nombre, t.categoria, t.sexo, p.id,
    coalesce(cpt.nombre_mostrado, trim(p.nombre || ' ' || coalesce(p.apellido1,''))), cpt.dorsal, p.es_entrenador,
    s.jornada_numero, s.puntos
  FROM public.club_seasons se
  JOIN public.club_teams t ON t.season_id = se.id
  JOIN public.club_player_teams cpt ON cpt.team_id = t.id AND NOT cpt.baja
  JOIN public.club_players p ON p.id = cpt.player_id
  LEFT JOIN public.player_pool pp ON pp.club_player_id = p.id AND pp.season_id = se.id AND pp.rareza = 'normal'
  LEFT JOIN public.player_jornada_stats s ON s.player_id = pp.id
  WHERE se.id = _season_id AND se.estado <> 'borrador'
$$;
GRANT EXECUTE ON FUNCTION public.season_list(), public.season_history(uuid) TO anon, authenticated;
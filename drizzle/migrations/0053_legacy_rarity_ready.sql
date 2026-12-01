ALTER TABLE private.sobre_config ADD COLUMN IF NOT EXISTS pct_legacy numeric NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS private.legacy_conversion_backup (
  converted_at timestamptz NOT NULL DEFAULT now(),
  user_players_id uuid NOT NULL,
  user_id uuid NOT NULL,
  old_player_id text NOT NULL,
  new_player_id text NOT NULL,
  usos integer NOT NULL
);
REVOKE ALL ON private.legacy_conversion_backup FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.legacy_enabled() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'player-card-images' AND name LIKE 'templates/ficha_legacy.%');
$$;

CREATE OR REPLACE FUNCTION public.legacy_enabled() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT private.legacy_enabled(); $$;
GRANT EXECUTE ON FUNCTION public.legacy_enabled() TO anon, authenticated;

-- Random past jornada (with points) for every legacy card in closed jornadas of the active season
CREATE OR REPLACE FUNCTION private.fill_legacy_stats() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  insert into public.player_jornada_stats(player_id, jornada_numero, puntos, estado)
  select lp.id, j.numero,
    coalesce((select s.puntos from public.player_jornada_stats s join public.player_pool np on np.id = s.player_id
              where np.club_player_id = lp.club_player_id and np.rareza = 'normal' and s.puntos <> 0
              order by random() limit 1), 0),
    'disponible'
  from public.player_pool lp
  join public.jornadas j on j.season_id = lp.season_id and j.is_locked
  where lp.rareza = 'legacy' and lp.season_id = private.active_season_id()
  on conflict (player_id, jornada_numero) do nothing;
end $$;

-- Convert one inactive player to legacy
CREATE OR REPLACE FUNCTION private.convert_player_to_legacy(_player_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare base record; lid text; olds text[];
begin
  select * into base from public.player_pool
    where club_player_id = _player_id and season_id = private.active_season_id() and rareza = 'normal' limit 1;
  if base.id is null then return; end if;
  select array_agg(id) into olds from public.player_pool
    where club_player_id = _player_id and season_id = private.active_season_id() and rareza <> 'legacy';
  lid := base.id || '-legacy';
  insert into public.player_pool(id, nombre, apellido1, team_id, posicion, rating, rareza, dorsal, estado, club_player_id, season_id)
  values (lid, base.nombre, base.apellido1, base.team_id, base.posicion, base.rating, 'legacy', base.dorsal, base.estado, base.club_player_id, base.season_id)
  on conflict (id) do nothing;
  insert into public.player_pool_positions(player_id, posicion, es_principal)
    select lid, posicion, es_principal from public.player_pool_positions where player_id = base.id
  on conflict do nothing;
  insert into private.legacy_conversion_backup(user_players_id, user_id, old_player_id, new_player_id, usos)
    select id, user_id, player_id, lid, usos from public.user_players where player_id = any(olds);
  update public.user_players set player_id = lid where player_id = any(olds);
  update public.lineups l set
    portero = case when portero = any(olds) then lid else portero end,
    extremo_izq = case when extremo_izq = any(olds) then lid else extremo_izq end,
    extremo_der = case when extremo_der = any(olds) then lid else extremo_der end,
    lateral_izq = case when lateral_izq = any(olds) then lid else lateral_izq end,
    lateral_der = case when lateral_der = any(olds) then lid else lateral_der end,
    central = case when central = any(olds) then lid else central end,
    pivote = case when pivote = any(olds) then lid else pivote end,
    entrenador = case when entrenador = any(olds) then lid else entrenador end
  from public.jornadas j
  where j.id = l.jornada_id and not j.is_locked and not l.locked
    and not exists (select 1 from public.jornada_alineaciones_congeladas f where f.jornada_id = l.jornada_id)
    and array[portero,extremo_izq,extremo_der,lateral_izq,lateral_der,central,pivote,entrenador] && olds;
end $$;

-- Called after ficha_legacy is uploaded
CREATE OR REPLACE FUNCTION public.admin_activate_legacy() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare p record; n int := 0;
begin
  if not public.has_role(auth.uid(),'super_admin') then raise exception 'permiso denegado'; end if;
  if not private.legacy_enabled() then raise exception 'falta ficha_legacy'; end if;
  for p in select id from public.club_players where not activo loop
    perform private.convert_player_to_legacy(p.id); n := n + 1;
  end loop;
  update private.sobre_config set pct_normal = 68.8, pct_raro = 22.5, pct_legendario = 7.7, pct_legacy = 1 where pct_legacy = 0;
  perform private.fill_legacy_stats();
  return n;
end $$;
REVOKE ALL ON FUNCTION public.admin_activate_legacy() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_activate_legacy() TO authenticated;

-- Future deactivations convert at once when legacy is live
CREATE OR REPLACE FUNCTION public.set_player_activo(_player_id uuid, _activo boolean)
 RETURNS void LANGUAGE plpgsql SET search_path TO 'public' AS $function$
begin
  if not public.has_role(auth.uid(),'super_admin') then raise exception 'permiso denegado'; end if;
  update public.club_players set activo = _activo where id = _player_id;
  if not found then raise exception 'jugador/a no encontrado/a'; end if;
  if not _activo then
    perform private.clear_player_from_open_lineups(_player_id);
    if private.legacy_enabled() then perform private.convert_player_to_legacy(_player_id); perform private.fill_legacy_stats(); end if;
  end if;
end $function$;

-- New random legacy points when a jornada closes
CREATE OR REPLACE FUNCTION private.tg_jornada_locked_legacy() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if new.is_locked and not coalesce(old.is_locked,false) then perform private.fill_legacy_stats(); end if;
  return new;
end $$;
DROP TRIGGER IF EXISTS jornada_locked_legacy ON public.jornadas;
CREATE TRIGGER jornada_locked_legacy AFTER UPDATE OF is_locked ON public.jornadas
  FOR EACH ROW EXECUTE FUNCTION private.tg_jornada_locked_legacy();

DO $$ DECLARE d text; BEGIN
  -- Scoring: legacy x2
  FOREACH d IN ARRAY ARRAY['private.user_ranking()','private.user_ranking_by_jornada()','public.ranking_user_lineup(uuid,integer)'] LOOP
    d := pg_get_functiondef(d::regprocedure);
    IF position('WHEN ''legendario'' THEN 1.5 ELSE 1' IN d) = 0 THEN RAISE EXCEPTION 'multiplier differs'; END IF;
    EXECUTE replace(d, 'WHEN ''legendario'' THEN 1.5 ELSE 1', 'WHEN ''legendario'' THEN 1.5 WHEN ''legacy'' THEN 2 ELSE 1');
  END LOOP;

  -- Recalc never computes or zeroes legacy cards (their points are the random picks)
  d := pg_get_functiondef('public.recalc_player_stats()'::regprocedure);
  IF position('pp.season_id=m.season_id' IN d) = 0 OR position('and s.puntos<>0;' IN d) = 0
     OR position('pp.season_id=(select m3.season_id' IN d) = 0 THEN RAISE EXCEPTION 'recalc differs'; END IF;
  d := replace(d, 'pp.season_id=m.season_id', 'pp.season_id=m.season_id and pp.rareza<>''legacy''');
  d := replace(d, 'pp.season_id=(select m3.season_id', 'pp.rareza<>''legacy'' and pp.season_id=(select m3.season_id');
  d := replace(d, 'and s.puntos<>0;', 'and s.puntos<>0 and not exists(select 1 from public.player_pool lp where lp.id=s.player_id and lp.rareza=''legacy'');');
  EXECUTE d;

  -- Packs: legacy cards of inactive players at pct_legacy, only when enabled
  d := pg_get_functiondef('private.open_sobre(text)'::regprocedure);
  IF position('where coalesce(cp.activo, true) and pp.season_id = private.active_season_id() and pp.rareza::text <> ''legacy'';' IN d) = 0
     OR position('target := case when r < cfg.pct_legendario then' IN d) = 0 THEN RAISE EXCEPTION 'open_sobre differs'; END IF;
  d := replace(d, 'where coalesce(cp.activo, true) and pp.season_id = private.active_season_id() and pp.rareza::text <> ''legacy'';',
    'where pp.season_id = private.active_season_id() and ((coalesce(cp.activo, true) and pp.rareza::text <> ''legacy'') or (pp.rareza::text = ''legacy'' and private.legacy_enabled()));');
  d := replace(d, 'target := case when r < cfg.pct_legendario then',
    'target := case when private.legacy_enabled() and r < cfg.pct_legacy then ''legacy''::card_rareza when r < cfg.pct_legacy + cfg.pct_legendario then');
  d := replace(d, 'when r < cfg.pct_legendario + cfg.pct_raro then', 'when r < cfg.pct_legacy + cfg.pct_legendario + cfg.pct_raro then');
  EXECUTE d;

  -- Admin pack % keep summing 100 together with legacy
  d := pg_get_functiondef('public.admin_save_sobre_config(numeric,numeric,numeric)'::regprocedure);
  IF position('abs(_normal + _raro + _legendario - 100)' IN d) = 0 THEN RAISE EXCEPTION 'sobre config differs'; END IF;
  EXECUTE replace(d, 'abs(_normal + _raro + _legendario - 100)', 'abs(_normal + _raro + _legendario + coalesce((select pct_legacy from private.sobre_config limit 1),0) - 100)');

  -- Lineups accept legacy cards of inactive players
  d := pg_get_functiondef('public.tg_validate_lineup()'::regprocedure);
  IF position('where pp.id = pid and not cp.activo)' IN d) = 0 THEN RAISE EXCEPTION 'validate differs'; END IF;
  EXECUTE replace(d, 'where pp.id = pid and not cp.activo)', 'where pp.id = pid and not cp.activo and pp.rareza::text <> ''legacy'')');
END $$;
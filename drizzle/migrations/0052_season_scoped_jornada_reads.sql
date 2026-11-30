DO $$ DECLARE d text; BEGIN
  d := pg_get_functiondef('public.ranking_user_lineup(uuid,integer)'::regprocedure);
  IF position('JOIN public.jornadas j ON j.id = f.jornada_id' IN d) = 0 OR position('JOIN public.jornadas j ON j.id = l.jornada_id' IN d) = 0 THEN RAISE EXCEPTION 'ranking_user_lineup differs'; END IF;
  d := replace(d, 'JOIN public.jornadas j ON j.id = f.jornada_id', 'JOIN public.jornadas j ON j.id = f.jornada_id AND j.season_id = private.active_season_id()');
  d := replace(d, 'JOIN public.jornadas j ON j.id = l.jornada_id', 'JOIN public.jornadas j ON j.id = l.jornada_id AND j.season_id = private.active_season_id()');
  EXECUTE d;
  d := pg_get_functiondef('public.player_availability_history(uuid)'::regprocedure);
  IF position('WHERE j.is_locked AND NOT j.is_active' IN d) = 0 THEN RAISE EXCEPTION 'availability differs'; END IF;
  EXECUTE replace(d, 'WHERE j.is_locked AND NOT j.is_active', 'WHERE j.is_locked AND NOT j.is_active AND j.season_id = private.active_season_id()');
END $$;
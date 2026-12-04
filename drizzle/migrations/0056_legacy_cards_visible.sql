CREATE POLICY "read legacy cards" ON public.player_pool FOR SELECT TO anon, authenticated
USING (rareza = 'legacy' AND public.legacy_enabled() AND season_id = private.active_season_id());

CREATE POLICY "read legacy club players" ON public.club_players FOR SELECT TO anon, authenticated
USING (activo = false AND public.legacy_enabled() AND EXISTS (SELECT 1 FROM public.player_pool pp WHERE pp.club_player_id = club_players.id AND pp.rareza = 'legacy' AND pp.season_id = private.active_season_id()));

CREATE POLICY "read legacy card stats" ON public.player_jornada_stats FOR SELECT TO anon, authenticated
USING (jornada_numero > 0 AND public.legacy_enabled() AND EXISTS (SELECT 1 FROM public.player_pool pp WHERE pp.id = player_jornada_stats.player_id AND pp.rareza = 'legacy' AND pp.season_id = private.active_season_id()));

CREATE POLICY "read legacy card positions" ON public.player_pool_positions FOR SELECT TO anon, authenticated
USING (public.legacy_enabled() AND EXISTS (SELECT 1 FROM public.player_pool pp WHERE pp.id = player_pool_positions.player_id AND pp.rareza = 'legacy' AND pp.season_id = private.active_season_id()));
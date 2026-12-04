CREATE OR REPLACE FUNCTION private.is_legacy_club_player(_club_player_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.player_pool pp
    WHERE pp.club_player_id = _club_player_id
      AND pp.rareza = 'legacy'
      AND pp.season_id = private.active_season_id()
  )
$$;

GRANT USAGE ON SCHEMA private TO anon, authenticated;
REVOKE ALL ON FUNCTION private.is_legacy_club_player(uuid) FROM public;
GRANT EXECUTE ON FUNCTION private.is_legacy_club_player(uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "read legacy club players" ON public.club_players;
CREATE POLICY "read legacy club players" ON public.club_players FOR SELECT TO anon, authenticated
USING (activo = false AND public.legacy_enabled() AND private.is_legacy_club_player(id));
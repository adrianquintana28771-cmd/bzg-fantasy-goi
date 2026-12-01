DROP POLICY IF EXISTS "read active player team memberships" ON public.club_player_teams;
CREATE POLICY "read active player team memberships" ON public.club_player_teams
FOR SELECT TO anon, authenticated USING (
  NOT baja
  AND EXISTS (SELECT 1 FROM public.club_players p WHERE p.id = club_player_teams.player_id AND p.activo = true)
  AND EXISTS (SELECT 1 FROM public.club_teams t JOIN public.club_seasons s ON s.id = t.season_id
              WHERE t.id = club_player_teams.team_id AND s.is_active = true)
);

CREATE OR REPLACE FUNCTION public.open_sobre(_tipo text DEFAULT 'normal'::text)
 RETURNS TABLE(p_id text, p_nombre text, p_posicion plantilla_posicion, p_rating integer, p_rareza card_rareza)
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF private.has_role(auth.uid(), 'super_admin'::app_role) THEN
    RAISE EXCEPTION 'staff_no_sobres';
  END IF;
  RETURN QUERY SELECT * FROM private.open_sobre(_tipo);
END;
$function$;
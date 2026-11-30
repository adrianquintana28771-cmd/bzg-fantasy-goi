CREATE SCHEMA IF NOT EXISTS backup_20261130;
REVOKE ALL ON SCHEMA backup_20261130 FROM PUBLIC, anon, authenticated;
CREATE TABLE backup_20261130.manifest (tabla text PRIMARY KEY, filas bigint NOT NULL, checksum text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
DO $$
DECLARE t text; n bigint; c text;
BEGIN
  FOREACH t IN ARRAY ARRAY['club_action_types','club_match_actions','club_match_players','club_matches','club_player_positions','club_player_teams','club_players','club_positions','club_seasons','club_teams','home_featured_visibility','inventory_usage_backup','jornada_alineaciones_congeladas','jornadas','lineups','match_sources','misiones','player_card_images','player_jornada_stats','player_pool','player_pool_positions','player_usage','prediccion_recompensas','predicciones','profiles','user_misiones','user_players','user_roles','user_wallet'] LOOP
    EXECUTE format('CREATE TABLE backup_20261130.%I AS TABLE public.%I', t, t);
    EXECUTE format('SELECT count(*), md5(coalesce(string_agg(md5(x::text), '''' ORDER BY md5(x::text)), '''')) FROM public.%I x', t) INTO n, c;
    INSERT INTO backup_20261130.manifest(tabla, filas, checksum) VALUES (t, n, c);
    EXECUTE format('REVOKE ALL ON backup_20261130.%I FROM PUBLIC, anon, authenticated', t);
  END LOOP;
END $$;
REVOKE ALL ON backup_20261130.manifest FROM PUBLIC, anon, authenticated;
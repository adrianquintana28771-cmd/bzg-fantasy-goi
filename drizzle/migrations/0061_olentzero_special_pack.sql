ALTER TABLE public.user_wallet ADD COLUMN sobres_olentzero integer NOT NULL DEFAULT 0 CHECK (sobres_olentzero >= 0);
CREATE OR REPLACE FUNCTION private.open_olentzero()
RETURNS TABLE(p_id text,p_nombre text,p_posicion public.plantilla_posicion,p_rating integer,p_rareza public.card_rareza)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); saldo integer; i integer; target public.card_rareza; chosen record; selected_ids text[]:=ARRAY[]::text[];
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
 IF EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role IN ('admin','manager','super_admin','admin_misiones')) THEN RAISE EXCEPTION 'staff_no_sobres'; END IF;
 SELECT sobres_olentzero INTO saldo FROM public.user_wallet WHERE user_id=uid FOR UPDATE;
 IF coalesce(saldo,0)<=0 THEN RAISE EXCEPTION 'sin sobres olentzero'; END IF;
 UPDATE public.user_wallet SET sobres_olentzero=sobres_olentzero-1 WHERE user_id=uid;
 FOR i IN 1..3 LOOP
  target:=CASE WHEN i<=2 THEN 'normal'::public.card_rareza ELSE 'raro'::public.card_rareza END;
  SELECT pp.id,pp.nombre,pp.posicion,pp.rating,pp.rareza INTO chosen FROM public.player_pool pp LEFT JOIN public.club_players cp ON cp.id=pp.club_player_id
  WHERE pp.season_id=private.active_season_id() AND coalesce(cp.activo,true) AND pp.rareza=target
  ORDER BY EXISTS(SELECT 1 FROM public.user_card_history h WHERE h.user_id=uid AND h.player_id=pp.id), pp.id=ANY(selected_ids), random() LIMIT 1;
  IF chosen.id IS NULL THEN RAISE EXCEPTION 'sin cartas de rareza requerida'; END IF;
  INSERT INTO public.user_players(user_id,player_id,usos) VALUES(uid,chosen.id,2);
  selected_ids:=array_append(selected_ids,chosen.id);
  p_id:=chosen.id; p_nombre:=chosen.nombre; p_posicion:=chosen.posicion; p_rating:=chosen.rating; p_rareza:=chosen.rareza;
  RETURN NEXT;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION private.open_olentzero() FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.open_sobre(_tipo text DEFAULT 'normal')
RETURNS TABLE(p_id text,p_nombre text,p_posicion public.plantilla_posicion,p_rating integer,p_rareza public.card_rareza)
LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF private.has_role(auth.uid(),'super_admin'::public.app_role) THEN RAISE EXCEPTION 'staff_no_sobres'; END IF;
 IF _tipo='olentzero' THEN RETURN QUERY SELECT * FROM private.open_olentzero();
 ELSE RETURN QUERY SELECT * FROM private.open_sobre(_tipo); END IF;
END $$;
GRANT EXECUTE ON FUNCTION private.open_olentzero() TO authenticated;
CREATE OR REPLACE FUNCTION private.claim_qr(_codigo text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); m record; nuevo_saldo int; ultimo timestamptz; falta int;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
 IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=uid AND role IN ('admin','manager','super_admin','admin_misiones')) THEN RAISE EXCEPTION 'no permitido'; END IF;
 PERFORM private.ensure_weekend_codes();
 PERFORM pg_advisory_xact_lock(hashtext('claim_qr:'||uid::text));
 SELECT id,recompensa_sobres,caduca_at,activa_desde,tipo_sobre INTO m FROM public.misiones
 WHERE is_active AND codigo_qr IS NOT NULL AND lower(codigo_qr)=lower(trim(_codigo))
 ORDER BY private.mission_code_available(activa_desde,caduca_at,now()) DESC,created_at DESC LIMIT 1;
 IF m IS NULL THEN RAISE EXCEPTION 'código no válido'; END IF;
 IF m.activa_desde IS NOT NULL AND m.activa_desde>now() THEN RAISE EXCEPTION 'código aún no activo'; END IF;
 IF NOT private.mission_code_available(m.activa_desde,m.caduca_at,now()) THEN RAISE EXCEPTION 'código caducado'; END IF;
 IF EXISTS(SELECT 1 FROM public.user_misiones WHERE user_id=uid AND mision_id=m.id) THEN RAISE EXCEPTION 'ya has canjeado este código'; END IF;
 SELECT max(um.claimed_at) INTO ultimo FROM public.user_misiones um JOIN public.misiones mm ON mm.id=um.mision_id WHERE um.user_id=uid AND mm.codigo_qr IS NOT NULL;
 IF ultimo IS NOT NULL AND ultimo+interval '1 hour'>now() THEN
  falta:=ceil(extract(epoch FROM (ultimo+interval '1 hour'-now())))::int;
  RAISE EXCEPTION 'espera_codigo:%',falta;
 END IF;
 INSERT INTO public.user_misiones(user_id,mision_id) VALUES(uid,m.id);
 INSERT INTO public.user_wallet(user_id) VALUES(uid) ON CONFLICT(user_id) DO NOTHING;
 IF m.tipo_sobre='olentzero' THEN
  UPDATE public.user_wallet SET sobres_olentzero=sobres_olentzero+m.recompensa_sobres WHERE user_id=uid RETURNING sobres_olentzero INTO nuevo_saldo;
 ELSE
  UPDATE public.user_wallet SET sobres_premium=sobres_premium+m.recompensa_sobres WHERE user_id=uid RETURNING sobres_premium INTO nuevo_saldo;
 END IF;
 RETURN nuevo_saldo;
END $$;
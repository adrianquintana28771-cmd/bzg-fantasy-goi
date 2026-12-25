-- Read-only timing tests against the actual configured gift and redemption predicate.
SELECT 'Only today: blocked before Madrid midnight' AS test,
 NOT private.mission_code_available(activa_desde,caduca_at,'2026-12-24 23:59:59+01') AS passed
FROM public.misiones WHERE codigo_qr='olentzero'
UNION ALL
SELECT 'Available at Madrid midnight',private.mission_code_available(activa_desde,caduca_at,'2026-12-25 00:00:00+01')
FROM public.misiones WHERE codigo_qr='olentzero'
UNION ALL
SELECT 'Available through the last fraction of today',private.mission_code_available(activa_desde,caduca_at,'2026-12-25 23:59:59.999+01')
FROM public.misiones WHERE codigo_qr='olentzero'
UNION ALL
SELECT 'Unavailable tomorrow',NOT private.mission_code_available(activa_desde,caduca_at,'2026-12-26 00:00:00+01')
FROM public.misiones WHERE codigo_qr='olentzero';

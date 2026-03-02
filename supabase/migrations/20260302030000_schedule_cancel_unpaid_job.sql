-- Run unpaid reservation cancellation hourly via pg_cron.
-- This keeps local/staging/prod aligned without relying on manual invocation.

CREATE OR REPLACE FUNCTION public.cancel_unpaid_reservations_job()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cancelled_count integer := 0;
BEGIN
  WITH targets AS (
    SELECT r.id
    FROM public.reservations r
    WHERE r.status = 'pending'
      AND r.created_at < now() - interval '24 hours'
      AND NOT EXISTS (
        SELECT 1
        FROM public.payments p
        WHERE p.reservation_id = r.id
          AND p.status = 'paid'
      )
  )
  UPDATE public.reservations r
  SET status = 'cancelled',
      updated_at = now()
  WHERE r.id IN (SELECT id FROM targets);

  GET DIAGNOSTICS cancelled_count = ROW_COUNT;
  RETURN cancelled_count;
END;
$$;

DO $$
DECLARE
  existing_job_id integer;
BEGIN
  SELECT jobid
  INTO existing_job_id
  FROM cron.job
  WHERE jobname = 'cancel-unpaid-reservations-hourly'
  LIMIT 1;

  IF existing_job_id IS NOT NULL THEN
    PERFORM cron.unschedule(existing_job_id);
  END IF;

  PERFORM cron.schedule(
    'cancel-unpaid-reservations-hourly',
    '5 * * * *',
    $cron$SELECT public.cancel_unpaid_reservations_job();$cron$
  );
END;
$$;

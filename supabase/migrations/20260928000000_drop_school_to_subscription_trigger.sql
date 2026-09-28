-- Drop reverse trigger and function on schools table that erroneously overwrote tenant subscription
DROP TRIGGER IF EXISTS trg_sync_school_to_subscription ON public.schools;
DROP FUNCTION IF EXISTS public.sync_school_plan_to_subscription();

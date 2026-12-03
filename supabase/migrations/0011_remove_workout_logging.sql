-- Remove the deferred complete-WOD model while preserving all exercise sessions.
alter table public."session"
drop column if exists workout_log_id;

alter table public."session"
drop column if exists context;

drop table if exists public.workout_log;
drop type if exists public.workout_score_type;
drop type if exists public.workout_scaling;
drop type if exists public.training_context;

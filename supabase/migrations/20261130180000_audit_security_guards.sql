-- Security & integrity hardening from the 2026-11 full audit.
-- Apply after 20260901104635_blitz_best_only.sql. Safe to re-run.
--
-- 1. leaderboard_reports: prevent authenticated clients from forging
--    moderation fields (status, resolved_at, moderator_note), cap
--    moderator_note length, verify score_id exists on the target board,
--    and cap per-reporter report volume/rate.
-- 2. blitz_scores: enforce best-only updates atomically via a BEFORE UPDATE
--    trigger so concurrent upserts cannot regress a higher score/time.
-- 3. score_submission_log: atomic rate-limit check + log claim RPC using an
--    advisory transaction lock per user so bursts and 23505 conflicts cannot
--    bypass the 20/10m window.
-- 4. Defense-in-depth grants: REVOKE ALL / REVOKE TRUNCATE from PUBLIC, anon,
--    and authenticated across tables created in migrations 001-006, then
--    re-grant only the minimal required privileges.

-- ---------------------------------------------------------------------------
-- 1. leaderboard_reports: column-level INSERT, strict policy, & guard trigger
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'leaderboard_reports_moderator_note_len'
      and conrelid = 'public.leaderboard_reports'::regclass
  ) then
    alter table public.leaderboard_reports
      add constraint leaderboard_reports_moderator_note_len
      check (moderator_note is null or char_length(moderator_note) <= 2000);
  end if;
end;
$$;

create or replace function public.guard_leaderboard_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_count integer;
  total_count integer;
  target_exists boolean;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.reporter_id is distinct from auth.uid() then
      raise exception 'leaderboard_reports.reporter_id mismatch';
    end if;
    if new.status is distinct from 'pending'
       or new.resolved_at is not null
       or new.moderator_note is not null then
      raise exception 'leaderboard_reports.moderation_fields_forbidden';
    end if;
    new.status := 'pending';
    new.resolved_at := null;
    new.moderator_note := null;
    new.created_at := now();
  end if;

  if char_length(trim(coalesce(new.reason, ''))) < 8
     or char_length(new.reason) > 500 then
    raise exception 'leaderboard_reports.reason length';
  end if;

  if new.board = 'daily' then
    select exists (select 1 from public.daily_scores where id = new.score_id)
      into target_exists;
  elsif new.board = 'blitz' then
    select exists (select 1 from public.blitz_scores where id = new.score_id)
      into target_exists;
  else
    target_exists := false;
  end if;

  if not target_exists then
    raise exception 'leaderboard_reports.score_id not found';
  end if;

  select count(*) into recent_count
  from public.leaderboard_reports
  where reporter_id = new.reporter_id
    and created_at >= now() - interval '24 hours';

  if recent_count >= 10 then
    raise exception 'leaderboard_reports.daily_rate_limit';
  end if;

  select count(*) into total_count
  from public.leaderboard_reports
  where reporter_id = new.reporter_id;

  if total_count >= 50 then
    raise exception 'leaderboard_reports.reporter_cap';
  end if;

  return new;
end;
$$;

drop trigger if exists leaderboard_reports_guard on public.leaderboard_reports;
create trigger leaderboard_reports_guard
  before insert on public.leaderboard_reports
  for each row execute function public.guard_leaderboard_report();

revoke all on function public.guard_leaderboard_report() from public;
revoke all on function public.guard_leaderboard_report() from anon, authenticated;

drop policy if exists "users create leaderboard reports" on public.leaderboard_reports;
create policy "users create leaderboard reports"
  on public.leaderboard_reports for insert
  to authenticated
  with check (
    auth.uid() = reporter_id
    and status = 'pending'
    and resolved_at is null
    and moderator_note is null
  );

-- ---------------------------------------------------------------------------
-- 2. blitz_scores: atomic best-only preservation on UPDATE (ON CONFLICT)
-- ---------------------------------------------------------------------------
create or replace function public.preserve_best_blitz_score()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.score > new.score
     or (old.score = new.score and old.survived_ms >= new.survived_ms) then
    new.score := old.score;
    new.survived_ms := old.survived_ms;
    new.diff := old.diff;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists blitz_scores_preserve_best on public.blitz_scores;
create trigger blitz_scores_preserve_best
  before update on public.blitz_scores
  for each row execute function public.preserve_best_blitz_score();

revoke all on function public.preserve_best_blitz_score() from public;
revoke all on function public.preserve_best_blitz_score() from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. score_submission_log: atomic rate-limit check and slot claim RPC
-- ---------------------------------------------------------------------------
create or replace function public.claim_score_submission_slot(
  p_user_id uuid,
  p_kind text,
  p_limit integer default 20,
  p_window_ms integer default 600000
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_count integer;
begin
  if p_user_id is null or p_kind not in ('daily', 'blitz') then
    raise exception 'claim_score_submission_slot.invalid_args';
  end if;
  if p_limit < 1 or p_window_ms < 1000 then
    raise exception 'claim_score_submission_slot.invalid_window';
  end if;

  perform pg_advisory_xact_lock(hashtext('ctv_score_rate:' || p_user_id::text));

  select count(*) into recent_count
  from public.score_submission_log
  where user_id = p_user_id
    and created_at >= now() - make_interval(secs => p_window_ms / 1000.0);

  if recent_count >= p_limit then
    return false;
  end if;

  insert into public.score_submission_log (user_id, kind)
  values (p_user_id, p_kind);

  return true;
end;
$$;

revoke all on function public.claim_score_submission_slot(uuid, text, integer, integer) from public;
revoke all on function public.claim_score_submission_slot(uuid, text, integer, integer) from anon, authenticated;
grant execute on function public.claim_score_submission_slot(uuid, text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Defense-in-depth grants (REVOKE ALL + TRUNCATE on 001-006 & tip_jar)
-- ---------------------------------------------------------------------------
-- Supabase default privileges grant ALL (including TRUNCATE, which bypasses
-- RLS) on public tables to anon/authenticated. Strip all privileges first and
-- re-grant only the minimum each role requires.

revoke all on table public.profiles from public, anon, authenticated;
revoke truncate on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to anon, authenticated, service_role;
grant update (display_name, updated_at) on table public.profiles to authenticated;
grant insert, update, delete on table public.profiles to service_role;

revoke all on table public.saves from public, anon, authenticated;
revoke truncate on table public.saves from public, anon, authenticated;
grant select, insert, update on table public.saves to authenticated, service_role;
grant delete on table public.saves to service_role;

revoke all on table public.daily_scores from public, anon, authenticated;
revoke truncate on table public.daily_scores from public, anon, authenticated;
grant select on table public.daily_scores to anon, authenticated, service_role;
grant insert, update, delete on table public.daily_scores to service_role;

revoke all on table public.blitz_scores from public, anon, authenticated;
revoke truncate on table public.blitz_scores from public, anon, authenticated;
grant select on table public.blitz_scores to anon, authenticated, service_role;
grant insert, update, delete on table public.blitz_scores to service_role;

revoke all on table public.run_ghosts from public, anon, authenticated;
revoke truncate on table public.run_ghosts from public, anon, authenticated;
grant select on table public.run_ghosts to anon, authenticated, service_role;
grant insert, update on table public.run_ghosts to authenticated, service_role;
grant delete on table public.run_ghosts to service_role;

revoke all on table public.score_submission_log from public, anon, authenticated;
revoke truncate on table public.score_submission_log from public, anon, authenticated;
grant select on table public.score_submission_log to authenticated, service_role;
grant insert, delete on table public.score_submission_log to service_role;

revoke all on table public.leaderboard_reports from public, anon, authenticated;
revoke truncate on table public.leaderboard_reports from public, anon, authenticated;
grant select on table public.leaderboard_reports to authenticated, service_role;
grant insert (reporter_id, board, score_id, reason) on table public.leaderboard_reports to authenticated;
grant insert, update, delete on table public.leaderboard_reports to service_role;

revoke all on table public.site_notices from public, anon, authenticated;
revoke truncate on table public.site_notices from public, anon, authenticated;
grant select on table public.site_notices to anon, authenticated, service_role;
grant insert, update on table public.site_notices to authenticated, service_role;
grant delete on table public.site_notices to service_role;

revoke all on table public.site_admins from public, anon, authenticated;
revoke truncate on table public.site_admins from public, anon, authenticated;
grant select on table public.site_admins to authenticated, service_role;
grant insert, update, delete on table public.site_admins to service_role;

revoke all on table public.tip_jar from public;
revoke truncate on table public.tip_jar from public, anon, authenticated;

notify pgrst, 'reload schema';

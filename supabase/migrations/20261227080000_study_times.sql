-- The study times that students choose, and whether they stayed until the end.
create table public.study_times (
  id uuid primary key,
  student_id uuid not null references public.students (id) on delete cascade,
  started_at timestamptz not null,
  -- With any time that was added later.
  planned_minutes smallint not null check (planned_minutes between 15 and 180),
  ended_early boolean not null
);
create index study_times_recent on public.study_times (student_id, started_at desc);

alter table public.study_times enable row level security;
revoke all on public.study_times from anon, authenticated;
grant select, insert on public.study_times to authenticated;
create policy "own study times" on public.study_times for select to authenticated
  using (student_id = (select auth.uid()));
create policy "add own study times" on public.study_times for insert to authenticated
  with check (student_id = (select auth.uid()) and started_at <= now() + interval '5 minutes');

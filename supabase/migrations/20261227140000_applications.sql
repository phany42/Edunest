-- What a student writes about themselves for applications, and what they applied for. Private to the student.

create table public.student_cvs (
    student_id uuid primary key references public.students (id) on delete cascade,
    headline text not null default '' check (length(headline) <= 200),
    education text not null default '' check (length(education) <= 1000),
    skills text not null default '' check (length(skills) <= 1000),
    projects text not null default '' check (length(projects) <= 2000),
    about text not null default '' check (length(about) <= 2000)
);

create table public.applications (
    student_id uuid not null references public.students (id) on delete cascade,
    opportunity_id uuid not null references public.opportunities (id) on delete cascade,
    status text not null check (status in ('applied', 'interview', 'selected', 'closed')),
    applied_on date not null default (now() at time zone 'Asia/Kolkata')::date,
    primary key (student_id, opportunity_id)
);
create index applications_opportunity on public.applications (opportunity_id);

alter table public.student_cvs enable row level security;
alter table public.applications enable row level security;
grant select, insert, update, delete on public.student_cvs, public.applications to authenticated, service_role;
create policy "own" on public.student_cvs for all to authenticated
    using (student_id = (select auth.uid()))
    with check (student_id = (select auth.uid()) and (select private.has_role('student')));
create policy "own" on public.applications for all to authenticated
    using (student_id = (select auth.uid()))
    with check (student_id = (select auth.uid()) and (select private.has_role('student')));

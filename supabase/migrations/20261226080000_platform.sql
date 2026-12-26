-- EduNest platform: accounts, study content, progress, opportunities, leaderboard and admin.
-- Every table has row level security. Nothing is reachable without an explicit grant below.

create extension if not exists btree_gist with schema extensions;

create schema private;

create type public.user_role as enum ('student', 'parent', 'admin');
create type public.session_outcome as enum ('COMPLETED', 'ENDED_EARLY', 'INTERRUPTED');
create type public.resource_kind as enum ('video', 'pdf', 'notes', 'model_paper', 'website');
create type public.opportunity_kind as enum ('job', 'internship', 'scholarship');

-- People ---------------------------------------------------------------------------------------

create table public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    role public.user_role not null,
    full_name text not null check (length(full_name) between 2 and 100),
    created_at timestamptz not null default now()
);

create table public.students (
    id uuid primary key references public.profiles (id) on delete cascade,
    user_code text not null unique check (user_code ~ '^EN[0-9]{8}$'),
    parent_name text not null check (length(parent_name) between 2 and 100),
    -- Digits with country code and no plus sign, the way Supabase Auth stores phone numbers.
    parent_phone text not null check (parent_phone ~ '^91[6-9][0-9]{9}$'),
    class_level text check (length(class_level) <= 40),
    board text check (length(board) <= 60),
    leaderboard_name text check (length(leaderboard_name) between 2 and 24),
    on_leaderboard boolean not null default false,
    check (not on_leaderboard or leaderboard_name is not null)
);
create index students_parent_phone on public.students (parent_phone);

-- A parent who has proved the phone number by OTP and agreed to EduNest holding this child's data.
create table public.parent_links (
    parent_id uuid not null references public.profiles (id) on delete cascade,
    student_id uuid not null references public.students (id) on delete cascade,
    approved_at timestamptz not null default now(),
    primary key (parent_id, student_id)
);
create index parent_links_student on public.parent_links (student_id);

-- Study ----------------------------------------------------------------------------------------

create table public.subjects (
    id smallint generated always as identity primary key,
    name text not null unique check (length(name) between 2 and 40),
    position smallint not null default 0
);

create table public.resources (
    id uuid primary key default gen_random_uuid(),
    subject_id smallint references public.subjects (id),
    title text not null check (length(title) between 3 and 150),
    description text not null default '' check (length(description) <= 500),
    kind public.resource_kind not null,
    url text check (url ~ '^https://'),
    -- Original EduNest notes. Everything else is a link to its official source.
    body text check (length(body) <= 50000),
    class_level text,
    board text,
    language text not null default 'English',
    source_name text not null,
    permission_note text not null,
    checked_on date not null,
    review_by date,
    published boolean not null default false,
    created_at timestamptz not null default now(),
    check ((kind = 'notes' and body is not null) or url is not null)
);
create index resources_subject on public.resources (subject_id) where published;

create table public.completed_resources (
    student_id uuid not null references public.students (id) on delete cascade,
    resource_id uuid not null references public.resources (id) on delete cascade,
    completed_at timestamptz not null default now(),
    primary key (student_id, resource_id)
);
create index completed_resources_resource on public.completed_resources (resource_id);

-- Adding milliseconds does not depend on the time zone, so this is safe to mark immutable, which an index needs.
create function private.session_range(started_at timestamptz, studied_ms integer) returns tstzrange
language sql immutable set search_path = '' as $$
    select tstzrange(started_at, started_at + studied_ms * interval '1 millisecond');
$$;

create table public.study_sessions (
    id uuid primary key,
    student_id uuid not null references public.students (id) on delete cascade,
    subject text not null check (length(subject) between 1 and 40),
    started_at timestamptz not null,
    planned_ms integer not null check (planned_ms between 1 and 10800000),
    studied_ms integer not null check (studied_ms between 0 and planned_ms),
    outcome public.session_outcome not null,
    received_at timestamptz not null default now(),
    -- One student cannot study twice at once, so rankings cannot be inflated with overlapping sessions.
    constraint no_overlap exclude using gist (
        student_id with =,
        private.session_range(started_at, studied_ms) with &&
    )
);
create index study_sessions_recent on public.study_sessions (student_id, started_at desc);

-- Opportunities --------------------------------------------------------------------------------

create table public.opportunities (
    id uuid primary key default gen_random_uuid(),
    kind public.opportunity_kind not null,
    title text not null check (length(title) between 3 and 150),
    organisation text not null,
    eligibility text not null default '',
    location text not null default '',
    fee text not null default '',
    deadline date,
    url text not null check (url ~ '^https://'),
    source_name text not null,
    checked_on date not null,
    published boolean not null default false,
    created_at timestamptz not null default now()
);

create table public.saved_opportunities (
    student_id uuid not null references public.students (id) on delete cascade,
    opportunity_id uuid not null references public.opportunities (id) on delete cascade,
    primary key (student_id, opportunity_id)
);
create index saved_opportunities_opportunity on public.saved_opportunities (opportunity_id);

-- Trust ----------------------------------------------------------------------------------------

create table public.content_reports (
    id uuid primary key default gen_random_uuid(),
    reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
    resource_id uuid references public.resources (id) on delete cascade,
    opportunity_id uuid references public.opportunities (id) on delete cascade,
    reason text not null check (length(reason) between 3 and 500),
    resolved boolean not null default false,
    created_at timestamptz not null default now(),
    check (num_nonnulls(resource_id, opportunity_id) = 1)
);
create index content_reports_reporter on public.content_reports (reporter_id);
create index content_reports_resource on public.content_reports (resource_id);
create index content_reports_opportunity on public.content_reports (opportunity_id);

create table public.admin_audit_logs (
    id bigint generated always as identity primary key,
    admin_id uuid references public.profiles (id) on delete set null,
    action text not null,
    table_name text not null,
    row_id text not null,
    details jsonb,
    created_at timestamptz not null default now()
);
create index admin_audit_logs_admin on public.admin_audit_logs (admin_id);

create table private.attempts (
    key text not null,
    at timestamptz not null default now()
);
create index attempts_key on private.attempts (key, at);

-- Who is asking --------------------------------------------------------------------------------

create function private.has_role(wanted public.user_role) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.profiles where id = (select auth.uid()) and role = wanted);
$$;

/* The caller's phone number, only if it was confirmed by OTP. */
create function private.verified_phone() returns text
language sql stable security definer set search_path = '' as $$
    select phone from auth.users where id = (select auth.uid()) and phone_confirmed_at is not null;
$$;

grant usage on schema private to authenticated, service_role;
revoke all on all functions in schema private from public;
grant execute on function private.has_role(public.user_role) to authenticated;
grant execute on function private.session_range(timestamptz, integer) to authenticated, service_role;

-- Access rules ---------------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.parent_links enable row level security;
alter table public.subjects enable row level security;
alter table public.resources enable row level security;
alter table public.completed_resources enable row level security;
alter table public.study_sessions enable row level security;
alter table public.opportunities enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.content_reports enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table private.attempts enable row level security;

revoke all on all tables in schema public from anon, authenticated;

grant select on public.profiles, public.students to authenticated;
create policy "own profile or admin" on public.profiles for select to authenticated
    using (id = (select auth.uid()) or (select private.has_role('admin')));
create policy "own record or admin" on public.students for select to authenticated
    using (id = (select auth.uid()) or (select private.has_role('admin')));
-- Name, class and board can be changed by the student. The parent's phone number cannot, because it decides
-- who may see the progress report. An admin changes it with admin_change_parent_phone.
grant update (class_level, board) on public.students to authenticated;
create policy "students edit their class" on public.students for update to authenticated
    using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select on public.subjects to authenticated;
grant insert, update, delete on public.subjects to authenticated;
create policy "everyone signed in reads subjects" on public.subjects for select to authenticated using (true);
create policy "admins add subjects" on public.subjects for insert to authenticated
    with check ((select private.has_role('admin')));
create policy "admins change subjects" on public.subjects for update to authenticated
    using ((select private.has_role('admin')));
create policy "admins delete subjects" on public.subjects for delete to authenticated
    using ((select private.has_role('admin')));

grant select, insert, update, delete on public.resources, public.opportunities to authenticated;
create policy "published or admin" on public.resources for select to authenticated
    using (published or (select private.has_role('admin')));
create policy "admins add" on public.resources for insert to authenticated
    with check ((select private.has_role('admin')));
create policy "admins change" on public.resources for update to authenticated
    using ((select private.has_role('admin')));
create policy "admins delete" on public.resources for delete to authenticated
    using ((select private.has_role('admin')));
create policy "published or admin" on public.opportunities for select to authenticated
    using (published or (select private.has_role('admin')));
create policy "admins add" on public.opportunities for insert to authenticated
    with check ((select private.has_role('admin')));
create policy "admins change" on public.opportunities for update to authenticated
    using ((select private.has_role('admin')));
create policy "admins delete" on public.opportunities for delete to authenticated
    using ((select private.has_role('admin')));

grant select, insert, delete on public.completed_resources, public.saved_opportunities to authenticated;
create policy "own" on public.completed_resources for all to authenticated
    using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));
create policy "own" on public.saved_opportunities for all to authenticated
    using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

-- Sessions can be added but never changed or deleted, so a report always shows what really happened.
grant select, insert on public.study_sessions to authenticated;
create policy "own sessions" on public.study_sessions for select to authenticated
    using (student_id = (select auth.uid()));
create policy "add own sessions" on public.study_sessions for insert to authenticated
    with check (
        student_id = (select auth.uid())
        and started_at + studied_ms * interval '1 millisecond' <= now() + interval '5 minutes'
    );

grant select on public.content_reports to authenticated;
grant insert (resource_id, opportunity_id, reason) on public.content_reports to authenticated;
grant update (resolved) on public.content_reports to authenticated;
create policy "students report content" on public.content_reports for insert to authenticated
    with check (reporter_id = (select auth.uid()));
create policy "own reports or admin" on public.content_reports for select to authenticated
    using (reporter_id = (select auth.uid()) or (select private.has_role('admin')));
create policy "admins resolve reports" on public.content_reports for update to authenticated
    using ((select private.has_role('admin')));

grant select on public.admin_audit_logs to authenticated;
create policy "admins read the log" on public.admin_audit_logs for select to authenticated
    using ((select private.has_role('admin')));

-- parent_links and attempts have no policies: only the functions below touch them.

-- Accounts (called by Edge Functions with the secret key) --------------------------------------

/* Records one try and says whether it is within the limit. */
create function public.allow_attempt(attempt_key text, max_tries integer, per interval) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
    tries integer;
begin
    perform pg_advisory_xact_lock(hashtextextended(attempt_key, 0));
    delete from private.attempts where at < now() - interval '1 day';
    select count(*) into tries from private.attempts where key = attempt_key and at > now() - per;
    if tries >= max_tries then
        return false;
    end if;
    insert into private.attempts (key) values (attempt_key);
    return true;
end;
$$;

/* Creates the student's records and returns the new user ID. */
create function public.create_student(
    new_id uuid, full_name text, parent_name text, parent_phone text, class_level text, board text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
    code text;
begin
    insert into public.profiles (id, role, full_name) values (new_id, 'student', create_student.full_name);
    loop
        code := 'EN' || lpad(floor(random() * 100000000)::bigint::text, 8, '0');
        begin
            insert into public.students (id, user_code, parent_name, parent_phone, class_level, board)
            values (
                new_id, code, create_student.parent_name, create_student.parent_phone,
                nullif(create_student.class_level, ''), nullif(create_student.board, '')
            );
            return code;
        exception when unique_violation then
            -- Another student already has this code, so try a new one.
        end;
    end loop;
end;
$$;

create function public.email_for_user_code(code text) returns text
language sql stable security definer set search_path = '' as $$
    select u.email from public.students s join auth.users u on u.id = s.id where s.user_code = code;
$$;

revoke all on function public.allow_attempt(text, integer, interval) from public, anon, authenticated;
revoke all on function public.create_student(uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.email_for_user_code(text) from public, anon, authenticated;
grant execute on function public.allow_attempt(text, integer, interval) to service_role;
grant execute on function public.create_student(uuid, text, text, text, text, text) to service_role;
grant execute on function public.email_for_user_code(text) to service_role;

-- Progress and parents -------------------------------------------------------------------------

/* One child's report. Days follow Indian time. */
create function private.progress_report(for_student uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    with days as (
        select d::date as day
        from generate_series(
            (now() at time zone 'Asia/Kolkata')::date - 6, (now() at time zone 'Asia/Kolkata')::date, interval '1 day'
        ) d
    ),
    week as (
        select *, (started_at at time zone 'Asia/Kolkata')::date as day
        from public.study_sessions
        where student_id = for_student
          and (started_at at time zone 'Asia/Kolkata')::date >= (now() at time zone 'Asia/Kolkata')::date - 6
    )
    select jsonb_build_object(
        'studied_ms', (select coalesce(sum(studied_ms), 0) from week),
        'sessions', (select count(*) from week),
        'finished_sessions', (select count(*) from week where outcome = 'COMPLETED'),
        'lessons_completed', (select count(*) from public.completed_resources where student_id = for_student),
        'days', (
            select jsonb_agg(jsonb_build_object(
                'day', days.day,
                'studied_ms', (select coalesce(sum(studied_ms), 0) from week where week.day = days.day)
            ) order by days.day) from days
        ),
        'subjects', (
            select coalesce(jsonb_agg(jsonb_build_object('subject', subject, 'studied_ms', ms) order by ms desc), '[]')
            from (select subject, sum(studied_ms) as ms from week group by subject) s
        )
    );
$$;
revoke all on function private.progress_report(uuid) from public;
revoke all on function private.verified_phone() from public;

create function public.my_progress() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
    if not private.has_role('student') then
        raise exception 'Only a student has a progress report' using errcode = '42501';
    end if;
    return private.progress_report(auth.uid());
end;
$$;

/*
 * The children registered with the caller's OTP-confirmed phone number. A report is included only after
 * the parent has approved the account; until then only the child's first name is shown.
 */
create function public.my_children() returns table (student_id uuid, name text, approved boolean, report jsonb)
language sql stable security definer set search_path = '' as $$
    select
        s.id,
        case when l.student_id is null then split_part(p.full_name, ' ', 1) else p.full_name end,
        l.student_id is not null,
        case when l.student_id is not null then private.progress_report(s.id) end
    from public.students s
    join public.profiles p on p.id = s.id
    left join public.parent_links l on l.student_id = s.id and l.parent_id = auth.uid()
    where s.parent_phone = private.verified_phone()
    order by p.full_name;
$$;

create function public.approve_child(child uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
    given_name text;
begin
    select s.parent_name into given_name from public.students s
    where s.id = child and s.parent_phone = private.verified_phone();
    if given_name is null then
        raise exception 'This child is not registered with your phone number' using errcode = '42501';
    end if;
    insert into public.profiles (id, role, full_name) values (auth.uid(), 'parent', given_name)
    on conflict (id) do nothing;
    if not private.has_role('parent') then
        raise exception 'This account is not a parent account' using errcode = '42501';
    end if;
    insert into public.parent_links (parent_id, student_id) values (auth.uid(), child) on conflict do nothing;
end;
$$;

-- Leaderboard ----------------------------------------------------------------------------------

/* Joining needs a parent's approval. A blank name leaves the leaderboard. */
create function public.set_leaderboard_name(new_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare
    clean text := nullif(trim(new_name), '');
begin
    if clean is not null and not exists (select 1 from public.parent_links where student_id = auth.uid()) then
        raise exception 'A parent has to approve your account first' using errcode = 'P0001';
    end if;
    update public.students
    set leaderboard_name = coalesce(clean, leaderboard_name), on_leaderboard = clean is not null
    where id = auth.uid();
end;
$$;

/* The last seven days' study time of students who joined. Real sessions only; real names are never shown. */
create function public.leaderboard() returns table (place bigint, name text, studied_ms bigint, is_me boolean)
language sql stable security definer set search_path = '' as $$
    with totals as (
        select s.id, s.leaderboard_name, sum(t.studied_ms)::bigint as ms
        from public.students s
        join public.study_sessions t on t.student_id = s.id and t.started_at > now() - interval '7 days'
        where s.on_leaderboard and private.has_role('student')
          and exists (select 1 from public.parent_links l where l.student_id = s.id)
        group by s.id, s.leaderboard_name
        having sum(t.studied_ms) > 0
    ),
    ranked as (select rank() over (order by ms desc) as place, * from totals)
    select place, leaderboard_name, ms, id = auth.uid() from ranked
    where place <= 50 or id = auth.uid()
    order by place, leaderboard_name;
$$;

-- Account and admin ----------------------------------------------------------------------------

create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
    delete from auth.users where id = auth.uid();
$$;

create function public.admin_change_parent_phone(student uuid, new_phone text) returns void
language plpgsql security definer set search_path = '' as $$
begin
    if not private.has_role('admin') then
        raise exception 'Only an admin can do this' using errcode = '42501';
    end if;
    update public.students set parent_phone = new_phone where id = student;
    -- The previous number must not keep access.
    delete from public.parent_links where student_id = student;
    insert into public.admin_audit_logs (admin_id, action, table_name, row_id)
    values (auth.uid(), 'CHANGE PARENT PHONE', 'students', student::text);
end;
$$;

revoke all on function public.my_progress(), public.my_children(), public.approve_child(uuid),
    public.set_leaderboard_name(text), public.leaderboard(), public.delete_my_account(),
    public.admin_change_parent_phone(uuid, text) from public, anon;
grant execute on function public.my_progress(), public.my_children(), public.approve_child(uuid),
    public.set_leaderboard_name(text), public.leaderboard(), public.delete_my_account(),
    public.admin_change_parent_phone(uuid, text) to authenticated;

create function private.log_admin_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    -- Changes made by migrations have no signed-in user and are not logged.
    if auth.uid() is not null then
        insert into public.admin_audit_logs (admin_id, action, table_name, row_id, details)
        values (
            auth.uid(), tg_op, tg_table_name,
            case when tg_op = 'DELETE' then to_jsonb(old) ->> 'id' else to_jsonb(new) ->> 'id' end,
            case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end - 'body'
        );
    end if;
    return null;
end;
$$;
create trigger log_change after insert or update or delete on public.resources
    for each row execute function private.log_admin_change();
create trigger log_change after insert or update or delete on public.opportunities
    for each row execute function private.log_admin_change();
create trigger log_change after insert or update or delete on public.subjects
    for each row execute function private.log_admin_change();
create trigger log_change after update on public.content_reports
    for each row execute function private.log_admin_change();
revoke all on function private.log_admin_change() from public;

grant select, insert, update, delete on all tables in schema public to service_role;

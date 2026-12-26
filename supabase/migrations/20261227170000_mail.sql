-- A parent's own email address, and which daily reports have been mailed.

create table public.parent_contacts (
    parent_id uuid primary key references public.profiles (id) on delete cascade,
    email text not null check (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);
alter table public.parent_contacts enable row level security;
grant select, insert, update, delete on public.parent_contacts to authenticated;
grant select on public.parent_contacts to service_role;
create policy "own" on public.parent_contacts for all to authenticated
    using (parent_id = (select auth.uid()))
    with check (parent_id = (select auth.uid()) and (select private.has_role('parent')));

create table public.report_deliveries (
    parent_id uuid not null references public.profiles (id) on delete cascade,
    student_id uuid not null references public.students (id) on delete cascade,
    day date not null,
    sent_at timestamptz not null default now(),
    unique (parent_id, student_id, day)
);
create index report_deliveries_student on public.report_deliveries (student_id);
alter table public.report_deliveries enable row level security;
grant select, delete on public.report_deliveries to service_role;

/* Up to 50 of today's reports that still have to be mailed. Taking them marks them as sent. */
create function public.take_report_mails()
returns table (parent_id uuid, student_id uuid, day date, email text, name text, report jsonb)
language sql security definer set search_path = '' as $$
    with taken as (
        insert into public.report_deliveries (parent_id, student_id, day)
        select l.parent_id, l.student_id, (now() at time zone 'Asia/Kolkata')::date
        from public.parent_links l
        join public.parent_contacts c on c.parent_id = l.parent_id
        where not exists (
            select 1 from public.report_deliveries d
            where d.parent_id = l.parent_id and d.student_id = l.student_id
                and d.day = (now() at time zone 'Asia/Kolkata')::date
        )
        limit 50
        on conflict do nothing
        returning report_deliveries.parent_id, report_deliveries.student_id, report_deliveries.day
    )
    select t.parent_id, t.student_id, t.day, c.email, p.full_name, private.day_report(t.student_id, t.day)
    from taken t
    join public.parent_contacts c on c.parent_id = t.parent_id
    join public.profiles p on p.id = t.student_id;
$$;
revoke all on function public.take_report_mails() from public, anon, authenticated;
grant execute on function public.take_report_mails() to service_role;

/*
 * Starts one of EduNest's scheduled functions. The address and the key are in the project's Vault. Until both are
 * there, nothing is sent.
 */
create function private.run_job(job text) returns void
language plpgsql security definer set search_path = '' as $$
declare
    address text;
    key text;
begin
    select decrypted_secret into address from vault.decrypted_secrets where name = 'project_url';
    select decrypted_secret into key from vault.decrypted_secrets where name = 'schedule_key';
    if address is null or key is null then
        return;
    end if;
    perform net.http_post(
        url => address || '/functions/v1/' || job,
        headers => jsonb_build_object('Content-Type', 'application/json', 'x-schedule-key', key),
        body => '{}'::jsonb,
        timeout_milliseconds => 60000
    );
end;
$$;
revoke all on function private.run_job(text) from public;

-- The in-memory database of the access tests has no scheduler.
do $$
begin
    if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
        create extension if not exists pg_cron;
        create extension if not exists pg_net with schema extensions;
        -- 8:30 in the evening in India, and once more for mails that failed.
        perform cron.schedule('daily-report', '0,30 15 * * *', $job$select private.run_job('daily-report')$job$);
    end if;
end;
$$;

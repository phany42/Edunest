-- Internships that EduNest may apply for by email: the employer agreed to it, and an adult student switched it on.

alter table public.opportunities
    add column apply_email text check (length(apply_email) <= 254 and apply_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    add column employer_agreed_on date,
    add check ((apply_email is null) = (employer_agreed_on is null)),
    add check (apply_email is null or kind = 'internship');

alter table public.students
    add column auto_apply boolean not null default false,
    add column adult_confirmed_on date,
    add check (not auto_apply or adult_confirmed_on is not null);

alter table public.applications add column sent_by_edunest boolean not null default false;

-- Kept even when the student removes the application, so that nothing is ever sent twice.
create table public.auto_applications (
    student_id uuid not null references public.students (id) on delete cascade,
    opportunity_id uuid not null references public.opportunities (id) on delete cascade,
    sent_on date not null default (now() at time zone 'Asia/Kolkata')::date,
    primary key (student_id, opportunity_id)
);
create index auto_applications_opportunity on public.auto_applications (opportunity_id);
alter table public.auto_applications enable row level security;
grant select, delete on public.auto_applications to service_role;

/* Which openings suit a class, by the names that openings use. Null when EduNest may not apply for this class. */
create function private.stages_for(class_level text) returns text[]
language sql immutable set search_path = '' as $$
    select case class_level when 'College' then array['Diploma', 'Degree'] when 'Job exams' then array['Graduate'] end;
$$;
revoke all on function private.stages_for(text) from public;

create function public.set_auto_apply(switch_on boolean, i_am_18 boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
    if switch_on then
        if i_am_18 is not true then
            raise exception 'EduNest applies only for students who are 18 or older';
        end if;
        if not exists (
            select 1 from public.students where id = auth.uid() and private.stages_for(class_level) is not null
        ) then
            raise exception 'This is only for College and Job exams';
        end if;
        if not exists (select 1 from public.student_cvs where student_id = auth.uid() and trim(headline) <> '') then
            raise exception 'Fill in your application profile first';
        end if;
    end if;
    update public.students set
        auto_apply = switch_on,
        adult_confirmed_on = case when switch_on then (now() at time zone 'Asia/Kolkata')::date else adult_confirmed_on end
    where id = auth.uid();
end;
$$;
revoke all on function public.set_auto_apply(boolean, boolean) from public, anon;
grant execute on function public.set_auto_apply(boolean, boolean) to authenticated;

/* The applications to send now, at most 5 a day for one student. Taking them marks them as sent. */
create function public.take_auto_applications()
returns table (
    student_id uuid, opportunity_id uuid, name text, email text, cv jsonb, title text, organisation text, apply_email text
)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
    today date := (now() at time zone 'Asia/Kolkata')::date;
begin
    -- Two runs at once would otherwise each count the same five.
    perform pg_advisory_xact_lock(hashtextextended('auto-apply', 0));
    return query
    with suitable as (
        select s.id as student, o.id as opening,
            row_number() over (partition by s.id order by o.deadline nulls last, o.title, o.id)
                + (select count(*) from public.auto_applications a where a.student_id = s.id and a.sent_on = today) as number
        from public.students s
        join public.student_cvs v on v.student_id = s.id and trim(v.headline) <> ''
        join public.opportunities o on o.published and o.kind = 'internship' and o.apply_email is not null
            and o.employer_agreed_on <= today and (o.deadline is null or o.deadline >= today)
            and (o.stages = '{}' or o.stages && private.stages_for(s.class_level))
        where s.auto_apply and s.adult_confirmed_on is not null and private.stages_for(s.class_level) is not null
            and not exists (select 1 from public.auto_applications a where a.student_id = s.id and a.opportunity_id = o.id)
            and not exists (select 1 from public.applications a where a.student_id = s.id and a.opportunity_id = o.id)
    ),
    taken as (
        insert into public.auto_applications (student_id, opportunity_id)
        select student, opening from suitable where number <= 5 limit 50
        returning student_id, opportunity_id
    )
    select t.student_id, t.opportunity_id, p.full_name, u.email::text, to_jsonb(v) - 'student_id', o.title, o.organisation, o.apply_email
    from taken t
    join public.profiles p on p.id = t.student_id
    join auth.users u on u.id = t.student_id
    join public.student_cvs v on v.student_id = t.student_id
    join public.opportunities o on o.id = t.opportunity_id;
end;
$$;
revoke all on function public.take_auto_applications() from public, anon, authenticated;
grant execute on function public.take_auto_applications() to service_role;

do $$
begin
    if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
        -- 10 in the morning in India. One that failed is tried again the next day.
        perform cron.schedule('auto-apply', '30 4 * * *', $job$select private.run_job('auto-apply')$job$);
    end if;
end;
$$;

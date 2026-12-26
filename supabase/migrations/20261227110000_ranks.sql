-- Ranks from quiz and puzzle points, among students of the same class. Study time no longer decides a place, because an
-- open lesson says little about what was learned.
drop function public.leaderboard();

create function private.require_student() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
    if not private.has_role('student') then
        raise exception 'Only for students' using errcode = '42501';
    end if;
end;
$$;

/* Everyone with points this week in the class of the student who asks. For the functions below only. */
create function private.class_places(for_subject text) returns table (place bigint, student_id uuid, points bigint)
language sql stable security definer set search_path = '' as $$
    select rank() over (order by sum(w.points) desc), w.student_id, sum(w.points)
    from private.week_points w
    where w.class_level = (select s.class_level from public.students s where s.id = auth.uid())
      and (for_subject is null or w.subject = for_subject)
    group by w.student_id;
$$;

/* The first 50 places and the student's own. Others appear only by nickname, and only once a parent has approved them.
   The student's own name is empty unless they joined. */
create function public.ranks(for_subject text) returns table (place bigint, name text, points bigint, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
    perform private.require_student();
    return query
        select p.place, case when s.on_leaderboard then s.leaderboard_name else '' end, p.points, s.id = auth.uid()
        from private.class_places(for_subject) p join public.students s on s.id = p.student_id
        where s.id = auth.uid() or (
            p.place <= 50 and s.on_leaderboard
            and exists (select 1 from public.parent_links l where l.student_id = s.id)
        )
        order by p.place, s.leaderboard_name;
end;
$$;

/* No row without points or without a class. */
create function public.my_rank() returns table (place bigint, of_students bigint, points bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
    perform private.require_student();
    return query
        select p.place, (select count(*) from private.class_places(null)), p.points
        from private.class_places(null) p where p.student_id = auth.uid();
end;
$$;

revoke all on function private.require_student(), private.class_places(text) from public;
revoke all on function public.ranks(text), public.my_rank() from public, anon;
grant execute on function public.ranks(text), public.my_rank() to authenticated;

-- Report ---------------------------------------------------------------------------------------

alter function private.progress_report(uuid) rename to week_report;

/* The report of the week, with the streak and the weak subjects. */
create function private.progress_report(for_student uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    with study_days as (
        select (started_at at time zone 'Asia/Kolkata')::date as day
        from public.study_sessions
        where student_id = for_student
        group by 1 having sum(studied_ms) >= 600000
    ),
    -- Days in a row share the same start: the day minus its number in the list.
    runs as (
        select max(day) as last_day, count(*) as days
        from (select day, day - (row_number() over (order by day))::integer as start from study_days) d
        group by start
    ),
    subjects as (
        select subject, round(100.0 * count(*) filter (where correct) / count(*)) as percent
        from public.play_answers
        where student_id = for_student and at > now() - interval '30 days'
        group by subject having count(*) >= 5
    )
    select private.week_report(for_student) || jsonb_build_object(
        'streak', coalesce((select days from runs where last_day >= (now() at time zone 'Asia/Kolkata')::date - 1), 0),
        'strengthen', (
            select coalesce(jsonb_agg(jsonb_build_object('subject', subject, 'percent', percent) order by percent, subject), '[]')
            from subjects where percent < 60
        )
    );
$$;
revoke all on function private.progress_report(uuid), private.week_report(uuid) from public;

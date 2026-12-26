-- What a student did on one Indian day, for the top of the parent's report and for the daily email.

create function private.day_report(for_student uuid, for_day date) returns jsonb
language sql stable security definer set search_path = '' as $$
    with bounds as (
        select for_day::timestamp at time zone 'Asia/Kolkata' as begins, (for_day + 1)::timestamp at time zone 'Asia/Kolkata' as ends
    ),
    sessions as (
        select coalesce(sum(s.studied_ms), 0) as studied_ms, coalesce(sum(s.times_left), 0) as times_left
        from public.study_sessions s, bounds b
        where s.student_id = for_student and s.started_at >= b.begins and s.started_at < b.ends
    ),
    answers as (
        select count(*) filter (where a.correct) as right_count, count(*) as answered
        from public.play_answers a, bounds b
        where a.student_id = for_student and a.at >= b.begins and a.at < b.ends
    )
    select jsonb_build_object(
        'studied_ms', s.studied_ms,
        'lessons', (
            select coalesce(jsonb_agg(l.title order by d.completed_at), '[]')
            from public.completed_lessons d join public.lessons l on l.id = d.lesson_id, bounds b
            where d.student_id = for_student and d.completed_at >= b.begins and d.completed_at < b.ends
        ),
        'right', a.right_count,
        'answered', a.answered,
        'ended_early', (
            select count(*) from public.study_times t, bounds b
            where t.student_id = for_student and t.ended_early and t.started_at >= b.begins and t.started_at < b.ends
        ),
        'times_left', s.times_left
    )
    from sessions s, answers a;
$$;
revoke all on function private.day_report(uuid, date) from public;

alter function private.progress_report(uuid) rename to month_report;

/* Today, the week, the streak and the weak subjects. */
create function private.progress_report(for_student uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    select private.month_report(for_student)
        || jsonb_build_object('today', private.day_report(for_student, (now() at time zone 'Asia/Kolkata')::date));
$$;
revoke all on function private.progress_report(uuid), private.month_report(uuid) from public;

-- Courses with lessons and quizzes, private notes, and a fuller report for students and parents.

create table public.courses (
    id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
    title text not null check (length(title) between 3 and 100),
    subject text not null check (length(subject) between 2 and 40),
    level text not null check (length(level) between 2 and 40),
    about text not null default '' check (length(about) <= 300),
    position integer not null default 0,
    published boolean not null default false,
    created_at timestamptz not null default now()
);

create table public.lessons (
    id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
    course_id text not null references public.courses (id) on delete cascade,
    chapter text not null check (length(chapter) between 2 and 80),
    title text not null check (length(title) between 3 and 120),
    minutes smallint not null check (minutes between 1 and 180),
    -- A YouTube video id. The video stays on YouTube and plays inside the lesson.
    video text check (video ~ '^[A-Za-z0-9_-]{11}$'),
    notes text not null default '' check (length(notes) <= 50000),
    position integer not null default 0,
    published boolean not null default true,
    created_at timestamptz not null default now()
);
create index lessons_course on public.lessons (course_id, position);

create table public.questions (
    id uuid primary key default gen_random_uuid(),
    lesson_id text not null references public.lessons (id) on delete cascade,
    position integer not null default 0,
    prompt text not null check (length(prompt) between 3 and 500),
    options text[] not null check (cardinality(options) between 2 and 6),
    answer smallint not null check (answer >= 0 and answer < cardinality(options)),
    why text not null default '' check (length(why) <= 500)
);
create index questions_lesson on public.questions (lesson_id, position);

create table public.completed_lessons (
    student_id uuid not null references public.students (id) on delete cascade,
    lesson_id text not null references public.lessons (id) on delete cascade,
    completed_at timestamptz not null default now(),
    primary key (student_id, lesson_id)
);
create index completed_lessons_lesson on public.completed_lessons (lesson_id);

create table public.quiz_attempts (
    id bigint generated always as identity primary key,
    student_id uuid not null references public.students (id) on delete cascade,
    lesson_id text not null references public.lessons (id) on delete cascade,
    score smallint not null,
    total smallint not null,
    created_at timestamptz not null default now(),
    check (score between 0 and total)
);
create index quiz_attempts_student on public.quiz_attempts (student_id, lesson_id);
create index quiz_attempts_lesson on public.quiz_attempts (lesson_id);

create table public.lesson_notes (
    student_id uuid not null references public.students (id) on delete cascade,
    lesson_id text not null references public.lessons (id) on delete cascade,
    body text not null check (length(body) <= 10000),
    updated_at timestamptz not null default now(),
    primary key (student_id, lesson_id)
);
create index lesson_notes_lesson on public.lesson_notes (lesson_id);

-- How often the student left the lesson during a session.
alter table public.study_sessions add column times_left integer not null default 0 check (times_left between 0 and 10000);

-- Access ---------------------------------------------------------------------------------------

alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.questions enable row level security;
alter table public.completed_lessons enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.lesson_notes enable row level security;

grant select, insert, update, delete on public.courses, public.lessons, public.questions to authenticated;
create policy "published or admin" on public.courses for select to authenticated
    using (published or (select private.has_role('admin')));
create policy "admins manage" on public.courses for all to authenticated
    using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
create policy "published or admin" on public.lessons for select to authenticated
    using (
        (published and exists (select 1 from public.courses c where c.id = course_id and c.published))
        or (select private.has_role('admin'))
    );
create policy "admins manage" on public.lessons for all to authenticated
    using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
-- Students get questions from lesson_questions, which leaves the answers out.
create policy "admins manage" on public.questions for all to authenticated
    using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

grant select, insert, delete on public.completed_lessons to authenticated;
create policy "own" on public.completed_lessons for all to authenticated
    using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

-- Scores are written by submit_quiz only.
grant select on public.quiz_attempts to authenticated;
create policy "own" on public.quiz_attempts for select to authenticated using (student_id = (select auth.uid()));

grant select, insert, update, delete on public.lesson_notes to authenticated;
create policy "own" on public.lesson_notes for all to authenticated
    using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

grant select, insert, update, delete on all tables in schema public to service_role;

-- Quizzes --------------------------------------------------------------------------------------

create function private.lesson_is_open(lesson text) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (
        select 1 from public.lessons l join public.courses c on c.id = l.course_id
        where l.id = lesson and l.published and c.published
    );
$$;
revoke all on function private.lesson_is_open(text) from public;

create function public.lesson_questions(lesson text) returns table (id uuid, prompt text, options text[])
language sql stable security definer set search_path = '' as $$
    select q.id, q.prompt, q.options from public.questions q
    where q.lesson_id = lesson and private.lesson_is_open(lesson)
    order by q.position;
$$;

/* Marks a quiz. `answers` maps each question id to the number of the chosen option, counted from 0. */
create function public.submit_quiz(lesson text, answers jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    results jsonb;
    right_count integer;
    question_count integer;
begin
    if not private.has_role('student') then
        raise exception 'Only a student can take a quiz' using errcode = '42501';
    end if;
    select
        jsonb_agg(jsonb_build_object(
            'id', q.id, 'answer', q.answer, 'why', q.why, 'correct', answers ->> q.id::text = q.answer::text
        ) order by q.position),
        count(*) filter (where answers ->> q.id::text = q.answer::text),
        count(*)
    into results, right_count, question_count
    from public.questions q
    where q.lesson_id = lesson and private.lesson_is_open(lesson);
    if question_count = 0 then
        raise exception 'This lesson has no quiz' using errcode = 'P0001';
    end if;
    insert into public.quiz_attempts (student_id, lesson_id, score, total)
    values (auth.uid(), lesson, right_count, question_count);
    return jsonb_build_object('score', right_count, 'total', question_count, 'results', results);
end;
$$;

revoke all on function public.lesson_questions(text), public.submit_quiz(text, jsonb) from public, anon;
grant execute on function public.lesson_questions(text), public.submit_quiz(text, jsonb) to authenticated;

-- Report ---------------------------------------------------------------------------------------

/* One child's report. Days follow Indian time. Quiz scores count the best attempt at each lesson. */
create or replace function private.progress_report(for_student uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    with today as (select (now() at time zone 'Asia/Kolkata')::date as day),
    week as (
        select s.*, (s.started_at at time zone 'Asia/Kolkata')::date as day
        from public.study_sessions s, today
        where s.student_id = for_student and (s.started_at at time zone 'Asia/Kolkata')::date > today.day - 7
    ),
    best as (
        select distinct on (a.lesson_id) a.lesson_id, a.score, a.total, a.created_at
        from public.quiz_attempts a
        where a.student_id = for_student
        order by a.lesson_id, a.score desc, a.created_at desc
    ),
    done as (
        select l.course_id, d.completed_at
        from public.completed_lessons d join public.lessons l on l.id = d.lesson_id
        where d.student_id = for_student
    )
    select jsonb_build_object(
        'studied_ms', (select coalesce(sum(studied_ms), 0) from week),
        'sessions', (select count(*) from week),
        'finished_sessions', (select count(*) from week where outcome = 'COMPLETED'),
        'times_left', (select coalesce(sum(times_left), 0) from week),
        'lessons_completed', (select count(*) from done),
        'lessons_this_week', (
            select count(*) from done, today where (completed_at at time zone 'Asia/Kolkata')::date > today.day - 7
        ),
        'quiz_percent', (select round(100.0 * sum(score) / nullif(sum(total), 0)) from best),
        'days', (
            select jsonb_agg(jsonb_build_object(
                'day', d::date,
                'studied_ms', (select coalesce(sum(studied_ms), 0) from week where week.day = d::date)
            ) order by d)
            from today, generate_series(today.day - 6, today.day, interval '1 day') d
        ),
        'subjects', (
            select coalesce(jsonb_agg(jsonb_build_object('subject', subject, 'studied_ms', ms) order by ms desc), '[]')
            from (select subject, sum(studied_ms) as ms from week group by subject) s
        ),
        'courses', (
            select coalesce(jsonb_agg(jsonb_build_object('title', title, 'done', finished, 'total', lessons) order by title), '[]')
            from (
                select c.title,
                    (select count(*) from done where done.course_id = c.id) as finished,
                    (select count(*) from public.lessons l where l.course_id = c.id and l.published) as lessons
                from public.courses c where c.id in (select course_id from done)
            ) c
        ),
        'quizzes', (
            select coalesce(jsonb_agg(jsonb_build_object(
                'lesson', title, 'subject', subject, 'score', score, 'total', total
            ) order by created_at desc), '[]')
            from (
                select l.title, c.subject, best.score, best.total, best.created_at
                from best join public.lessons l on l.id = best.lesson_id join public.courses c on c.id = l.course_id
                order by best.created_at desc limit 20
            ) q
        )
    );
$$;

create trigger log_change after insert or update or delete on public.courses
    for each row execute function private.log_admin_change();
create trigger log_change after insert or update or delete on public.lessons
    for each row execute function private.log_admin_change();

/* Saves a lesson and all its questions together, so a lesson is never left with half a quiz. */
create function public.admin_save_lesson(lesson jsonb, questions jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
    if not private.has_role('admin') then
        raise exception 'Only an admin can do this' using errcode = '42501';
    end if;
    insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position, published)
    values (
        lesson ->> 'id', lesson ->> 'course_id', lesson ->> 'chapter', lesson ->> 'title', (lesson ->> 'minutes')::smallint,
        lesson ->> 'video', lesson ->> 'notes', (lesson ->> 'position')::integer, (lesson ->> 'published')::boolean
    )
    on conflict (id) do update set
        chapter = excluded.chapter, title = excluded.title, minutes = excluded.minutes, video = excluded.video,
        notes = excluded.notes, published = excluded.published;
    delete from public.questions q where q.lesson_id = lesson ->> 'id';
    insert into public.questions (lesson_id, position, prompt, options, answer, why)
    select
        lesson ->> 'id', number, item ->> 'prompt',
        array(select jsonb_array_elements_text(item -> 'options')), (item ->> 'answer')::smallint, item ->> 'why'
    from jsonb_array_elements(questions) with ordinality as q (item, number);
end;
$$;
revoke all on function public.admin_save_lesson(jsonb, jsonb) from public, anon;
grant execute on function public.admin_save_lesson(jsonb, jsonb) to authenticated;

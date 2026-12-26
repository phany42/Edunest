-- Quiz rounds and word puzzles, made only from lessons the student has finished.

create table public.terms (
    id uuid primary key default gen_random_uuid(),
    lesson_id text not null references public.lessons (id) on delete cascade,
    term text not null check (term ~ '^[a-z]{3,14}$'),
    meaning text not null check (length(meaning) between 3 and 200)
);
create index terms_lesson on public.terms (lesson_id);

create table public.play_rounds (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students (id) on delete cascade,
    kind text not null check (kind in ('quiz', 'words', 'mistakes')),
    items uuid[] not null,
    created_at timestamptz not null default now(),
    finished_at timestamptz
);
create index play_rounds_student on public.play_rounds (student_id);

create table public.play_answers (
    id bigint generated always as identity primary key,
    student_id uuid not null references public.students (id) on delete cascade,
    -- A question or a term. It has no foreign key, because an admin may replace a quiz and the answer still counts.
    item_id uuid not null,
    item text not null check (item in ('question', 'term')),
    subject text not null,
    -- The student's class at that moment, so points stay in the class where they were earned.
    class_level text,
    correct boolean not null,
    at timestamptz not null default now()
);
create index play_answers_item on public.play_answers (student_id, item_id, at desc);
create index play_answers_recent on public.play_answers (at);

alter table public.terms enable row level security;
alter table public.play_rounds enable row level security;
alter table public.play_answers enable row level security;

-- Students get words from start_round only, which leaves the answers out.
grant select, insert, update, delete on public.terms to authenticated;
create policy "admins manage" on public.terms for all to authenticated
    using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
-- Written by the functions below only.
grant select on public.play_rounds, public.play_answers to authenticated;
create policy "own" on public.play_rounds for select to authenticated using (student_id = (select auth.uid()));
create policy "own" on public.play_answers for select to authenticated using (student_id = (select auth.uid()));
grant select, insert, update, delete on public.terms, public.play_rounds, public.play_answers to service_role;

/* A right answer gives points once a week, and only if it was the first answer that day. So nobody gains by looking at
   the answers and trying again. */
create view private.week_points as
with firsts as (
    select distinct on (student_id, item_id, (at at time zone 'Asia/Kolkata')::date) *
    from public.play_answers
    where at > now() - interval '7 days'
    order by student_id, item_id, (at at time zone 'Asia/Kolkata')::date, at
)
select distinct student_id, item_id, class_level, subject, case item when 'question' then 10 else 5 end as points
from firsts where correct;

/* The letters of a word in another order. */
create function private.shuffled(word text) returns text
language plpgsql volatile set search_path = '' as $$
declare
    mixed text;
begin
    for attempt in 1..20 loop
        select string_agg(letter, '' order by random()) into mixed from regexp_split_to_table(word, '') letter;
        exit when mixed <> word;
    end loop;
    return mixed;
end;
$$;

/* Null when there is nothing to ask: no finished lesson yet, or no mistake left. */
create function public.start_round(kind text, for_subject text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    picked uuid[];
    round uuid;
begin
    if not private.has_role('student') then
        raise exception 'Only a student can play' using errcode = '42501';
    end if;
    if kind = 'mistakes' then
        select array_agg(id) into picked from (
            select q.id
            from (
                select distinct on (a.item_id) a.item_id, a.correct
                from public.play_answers a
                where a.student_id = auth.uid() and a.item = 'question'
                order by a.item_id, a.at desc, a.id desc
            ) latest
            join public.questions q on q.id = latest.item_id
            join public.lessons l on l.id = q.lesson_id
            join public.courses c on c.id = l.course_id
            where not latest.correct and l.published and c.published and (for_subject is null or c.subject = for_subject)
            order by random() limit 10
        ) wrong;
    else
        select array_agg(id) into picked from (
            select i.id
            from (
                select q.id, q.lesson_id from public.questions q where kind = 'quiz'
                union all
                select t.id, t.lesson_id from public.terms t where kind = 'words'
            ) i
            join public.completed_lessons d on d.lesson_id = i.lesson_id and d.student_id = auth.uid()
            join public.lessons l on l.id = i.lesson_id
            join public.courses c on c.id = l.course_id
            where l.published and c.published and (for_subject is null or c.subject = for_subject)
            order by random() limit case kind when 'quiz' then 10 else 5 end
        ) finished;
    end if;
    if picked is null and kind in ('quiz', 'words', 'mistakes') then
        return null;
    end if;
    insert into public.play_rounds (student_id, kind, items) values (auth.uid(), kind, picked) returning id into round;
    return jsonb_build_object('id', round, 'kind', kind, 'items', (
        select jsonb_agg(coalesce(
            (select jsonb_build_object('id', q.id, 'prompt', q.prompt, 'options', q.options) from public.questions q where q.id = item),
            (select jsonb_build_object('id', t.id, 'prompt', t.meaning, 'letters', private.shuffled(t.term)) from public.terms t where t.id = item)
        ) order by number)
        from unnest(picked) with ordinality as p (item, number)
    ));
end;
$$;

/* Marks a round. `answers` maps an item to the number of the chosen option, or to the spelled word. */
create function public.finish_round(round uuid, answers jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    asked uuid[];
    results jsonb;
    right_count integer;
    points_before integer;
    points_after integer;
begin
    update public.play_rounds r set finished_at = now()
    where r.id = round and r.student_id = auth.uid() and r.finished_at is null
    returning r.items into asked;
    if asked is null then
        raise exception 'This round is already finished' using errcode = 'P0001';
    end if;
    select coalesce(sum(points), 0) into points_before from private.week_points where student_id = auth.uid();
    with marked as (
        select p.number, i.id, i.item, c.subject, i.answer, i.why, coalesce(i.correct, false) as correct
        from unnest(asked) with ordinality as p (item_id, number)
        join (
            select q.id, 'question' as item, q.lesson_id, q.options[q.answer + 1] as answer, q.why,
                answers ->> q.id::text = q.answer::text as correct
            from public.questions q
            union all
            select t.id, 'term', t.lesson_id, t.term, '',
                lower(regexp_replace(answers ->> t.id::text, '\s', '', 'g')) = t.term
            from public.terms t
        ) i on i.id = p.item_id
        join public.lessons l on l.id = i.lesson_id
        join public.courses c on c.id = l.course_id
    ),
    kept as (
        insert into public.play_answers (student_id, item_id, item, subject, class_level, correct)
        select s.id, m.id, m.item, m.subject, s.class_level, m.correct
        from marked m, public.students s where s.id = auth.uid()
    )
    select
        jsonb_agg(jsonb_build_object('id', id, 'correct', correct, 'answer', answer, 'why', why) order by number),
        count(*) filter (where correct)
    into results, right_count from marked;
    select coalesce(sum(points), 0) into points_after from private.week_points where student_id = auth.uid();
    return jsonb_build_object(
        'points', points_after - points_before, 'right', right_count, 'total', coalesce(jsonb_array_length(results), 0),
        'results', coalesce(results, '[]')
    );
end;
$$;

/* As before, and it now remembers every single answer for points and for mistakes. */
create or replace function public.submit_quiz(lesson text, answers jsonb) returns jsonb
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
    insert into public.play_answers (student_id, item_id, item, subject, class_level, correct)
    select s.id, q.id, 'question', c.subject, s.class_level, coalesce(answers ->> q.id::text = q.answer::text, false)
    from public.questions q
    join public.lessons l on l.id = q.lesson_id
    join public.courses c on c.id = l.course_id
    join public.students s on s.id = auth.uid()
    where q.lesson_id = lesson;
    return jsonb_build_object('score', right_count, 'total', question_count, 'results', results);
end;
$$;

revoke all on function private.shuffled(text) from public;
revoke all on function public.start_round(text, text), public.finish_round(uuid, jsonb) from public, anon;
grant execute on function public.start_round(text, text), public.finish_round(uuid, jsonb) to authenticated;

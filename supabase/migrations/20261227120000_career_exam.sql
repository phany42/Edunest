-- The career exam, and the latest result of each student.

create table public.career_questions (
    id uuid primary key default gen_random_uuid(),
    subject text not null check (subject in ('Maths', 'Physics', 'Chemistry', 'Biology', 'Commerce', 'Social')),
    position integer not null,
    prompt text not null check (length(prompt) between 3 and 500),
    options text[] not null check (cardinality(options) between 2 and 6),
    answer smallint not null check (answer >= 0 and answer < cardinality(options)),
    why text not null check (length(why) between 3 and 500)
);

create table public.career_results (
    student_id uuid primary key references public.students (id) on delete cascade,
    marks jsonb not null,
    likes text[] not null check (likes <@ array['MPC', 'BiPC', 'MBiPC', 'MEC', 'CEC']),
    taken_on timestamptz not null default now()
);

alter table public.career_questions enable row level security;
alter table public.career_results enable row level security;

-- Students get questions from career_questions() only, which leaves the answers out.
grant select, insert, update, delete on public.career_questions to authenticated;
create policy "admins manage" on public.career_questions for all to authenticated
    using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
-- Written by finish_career_exam only.
grant select on public.career_results to authenticated;
create policy "own" on public.career_results for select to authenticated using (student_id = (select auth.uid()));
grant select, insert, update, delete on public.career_questions, public.career_results to service_role;

create function public.career_questions() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
    perform private.require_student();
    return (
        select coalesce(jsonb_agg(jsonb_build_object('id', id, 'subject', subject, 'prompt', prompt, 'options', options) order by position), '[]')
        from public.career_questions
    );
end;
$$;

/* Marks the exam, in percent for each subject. A question without an answer counts as wrong. */
create function public.finish_career_exam(answers jsonb, likes text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    result jsonb;
begin
    perform private.require_student();
    select jsonb_object_agg(subject, percent) into result from (
        select q.subject, round(100.0 * count(*) filter (where answers ->> q.id::text = q.answer::text) / count(*)) as percent
        from public.career_questions q group by q.subject
    ) s;
    insert into public.career_results (student_id, marks, likes)
    values (auth.uid(), result, array(select distinct l from unnest(finish_career_exam.likes) l))
    on conflict (student_id) do update set marks = excluded.marks, likes = excluded.likes, taken_on = excluded.taken_on;
    return result;
end;
$$;

revoke all on function public.career_questions(), public.finish_career_exam(jsonb, text[]) from public, anon;
grant execute on function public.career_questions(), public.finish_career_exam(jsonb, text[]) to authenticated;

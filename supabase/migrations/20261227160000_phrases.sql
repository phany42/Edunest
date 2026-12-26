-- Phrases to hear and say aloud in a lesson: [{ "say", "means", "sound", "lang" }].
alter table public.lessons add column phrases jsonb not null default '[]' check (jsonb_typeof(phrases) = 'array');

-- As before, and it saves the phrases. A caller that sends none leaves them as they are.
create or replace function public.admin_save_lesson(lesson jsonb, questions jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
    if not private.has_role('admin') then
        raise exception 'Only an admin can do this' using errcode = '42501';
    end if;
    insert into public.lessons as l (id, course_id, chapter, title, minutes, video, notes, phrases, position, published)
    values (
        lesson ->> 'id', lesson ->> 'course_id', lesson ->> 'chapter', lesson ->> 'title', (lesson ->> 'minutes')::smallint,
        lesson ->> 'video', lesson ->> 'notes', coalesce(lesson -> 'phrases', '[]'), (lesson ->> 'position')::integer,
        (lesson ->> 'published')::boolean
    )
    on conflict (id) do update set
        chapter = excluded.chapter, title = excluded.title, minutes = excluded.minutes, video = excluded.video,
        notes = excluded.notes, phrases = coalesce(lesson -> 'phrases', l.phrases), published = excluded.published;
    delete from public.questions q where q.lesson_id = lesson ->> 'id';
    insert into public.questions (lesson_id, position, prompt, options, answer, why)
    select
        lesson ->> 'id', number, item ->> 'prompt',
        array(select jsonb_array_elements_text(item -> 'options')), (item ->> 'answer')::smallint, item ->> 'why'
    from jsonb_array_elements(questions) with ordinality as q (item, number);
end;
$$;

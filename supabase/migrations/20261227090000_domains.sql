-- Every course belongs to one area of the home page. Career guidance and quizzes have no courses.
alter table public.courses add column domain text not null default 'study'
    check (domain in ('study', 'coding', 'languages'));

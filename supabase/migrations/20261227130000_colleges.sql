-- Colleges for the career pages, and more about each scholarship, internship and job.

create table public.colleges (
    id uuid primary key default gen_random_uuid(),
    title text not null check (length(title) between 3 and 150),
    city text not null check (length(city) between 2 and 80),
    state text not null check (length(state) between 2 and 80),
    courses text[] not null default '{}',
    streams text[] not null default '{}' check (streams <@ array['MPC', 'BiPC', 'MBiPC', 'MEC', 'CEC']),
    url text not null check (url ~ '^https://'),
    source_name text not null check (length(source_name) > 0),
    checked_on date not null,
    published boolean not null default false,
    created_at timestamptz not null default now()
);

alter table public.colleges enable row level security;
grant select, insert, update, delete on public.colleges to authenticated, service_role;
create policy "published or admin" on public.colleges for select to authenticated
    using (published or (select private.has_role('admin')));
create policy "admins add" on public.colleges for insert to authenticated
    with check ((select private.has_role('admin')));
create policy "admins change" on public.colleges for update to authenticated
    using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
create policy "admins delete" on public.colleges for delete to authenticated
    using ((select private.has_role('admin')));
create trigger log_change after insert or update or delete on public.colleges
    for each row execute function private.log_admin_change();

alter table public.opportunities
    -- All India, or the state it is for.
    add column region text not null default 'All India' check (length(region) between 2 and 80),
    add column sector text check (sector in ('government', 'private')),
    -- Who it is for, such as School or Degree. Empty for everyone.
    add column stages text[] not null default '{}',
    add column published_on date not null default (now() at time zone 'Asia/Kolkata')::date;

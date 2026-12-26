-- What the owner can change on the website from /admin/website: photos, headings, address, policies.
-- Safe to run twice.
begin;

create table if not exists public.site_content (
  id boolean primary key default true check (id),
  content jsonb not null default '{}' check (jsonb_typeof(content) = 'object' and length(content::text) < 100000),
  updated_at timestamptz not null default now()
);
insert into public.site_content default values on conflict (id) do nothing;

alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant update on public.site_content to authenticated;

drop policy if exists "everyone sees site content" on public.site_content;
create policy "everyone sees site content" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "admins change site content" on public.site_content;
create policy "admins change site content" on public.site_content for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

commit;

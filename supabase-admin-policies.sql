-- YLN administrator policies.
-- Run this once in Supabase SQL Editor after creating the administrator Auth user.
-- This grants administrator access only to the verified email below.
-- Public visitors retain insert-only access to applications/messages and published announcements only.

alter table public.yln_members enable row level security;
alter table public.yln_messages enable row level security;
alter table public.yln_announcements enable row level security;

drop policy if exists "YLN admin can read applications" on public.yln_members;
create policy "YLN admin can read applications" on public.yln_members
 for select to authenticated
 using (lower(coalesce(auth.jwt() ->> 'email','')) = 'maiunguwajr001@gmail.com');

drop policy if exists "YLN admin can update applications" on public.yln_members;
create policy "YLN admin can update applications" on public.yln_members
 for update to authenticated
 using (lower(coalesce(auth.jwt() ->> 'email','')) = 'maiunguwajr001@gmail.com')
 with check (lower(coalesce(auth.jwt() ->> 'email','')) = 'maiunguwajr001@gmail.com');

drop policy if exists "YLN admin can read messages" on public.yln_messages;
create policy "YLN admin can read messages" on public.yln_messages
 for select to authenticated
 using (lower(coalesce(auth.jwt() ->> 'email','')) = 'maiunguwajr001@gmail.com');

drop policy if exists "YLN admin can manage announcements" on public.yln_announcements;
create policy "YLN admin can manage announcements" on public.yln_announcements
 for all to authenticated
 using (lower(coalesce(auth.jwt() ->> 'email','')) = 'maiunguwajr001@gmail.com')
 with check (lower(coalesce(auth.jwt() ->> 'email','')) = 'maiunguwajr001@gmail.com');

grant select, update on public.yln_members to authenticated;
grant select on public.yln_messages to authenticated;
grant select, insert, update, delete on public.yln_announcements to authenticated;
grant usage, select on all sequences in schema public to authenticated;

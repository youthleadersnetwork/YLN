-- YLN Phase 1: in-app notifications
-- Run this once in Supabase SQL Editor after reviewing the existing YLN schema.

create table if not exists public.yln_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_email text not null,
  member_id text,
  title text not null,
  message text not null,
  type text not null default 'general',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists yln_notifications_recipient_created_idx
  on public.yln_notifications (lower(recipient_email), created_at desc);

alter table public.yln_notifications enable row level security;

drop policy if exists "YLN users can read their notifications" on public.yln_notifications;
create policy "YLN users can read their notifications"
  on public.yln_notifications for select to authenticated
  using (
    lower(recipient_email) = lower((select auth.jwt() ->> 'email'))
    or lower((select auth.jwt() ->> 'email')) = 'maiunguwajr001@gmail.com'
  );

drop policy if exists "YLN users can mark their notifications read" on public.yln_notifications;
create policy "YLN users can mark their notifications read"
  on public.yln_notifications for update to authenticated
  using (
    lower(recipient_email) = lower((select auth.jwt() ->> 'email'))
    or lower((select auth.jwt() ->> 'email')) = 'maiunguwajr001@gmail.com'
  )
  with check (
    lower(recipient_email) = lower((select auth.jwt() ->> 'email'))
    or lower((select auth.jwt() ->> 'email')) = 'maiunguwajr001@gmail.com'
  );

grant select, update (is_read) on public.yln_notifications to authenticated;

create or replace function public.yln_notify_new_application()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.yln_notifications
    (recipient_email, member_id, title, message, type)
  values
    ('maiunguwajr001@gmail.com', new.id, 'New membership application',
     coalesce(new.name, 'A new applicant') || ' submitted a YLN membership application.',
     'new_application');
  return new;
end;
$$;

drop trigger if exists yln_new_application_notification on public.yln_members;
create trigger yln_new_application_notification
  after insert on public.yln_members
  for each row execute function public.yln_notify_new_application();

create or replace function public.yln_notify_member_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.yln_notifications
      (recipient_email, member_id, title, message, type)
    values
      (new.email, new.id,
       case new.status
         when 'Approved' then 'Your YLN application was approved'
         when 'Rejected' then 'Your YLN application status changed'
         else 'Your YLN application was updated'
       end,
       case new.status
         when 'Approved' then 'Congratulations! Your YLN membership application has been approved.'
         when 'Rejected' then 'Your YLN membership application was not approved. Please contact YLN support if you need more information.'
         else 'Your YLN application status is now ' || new.status || '.'
       end,
       'application_status');
  end if;
  return new;
end;
$$;

drop trigger if exists yln_member_status_notification on public.yln_members;
create trigger yln_member_status_notification
  after update of status on public.yln_members
  for each row execute function public.yln_notify_member_status_change();

-- Enable Supabase Realtime for the notification table, if it is not already published.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'yln_notifications'
  ) then
    alter publication supabase_realtime add table public.yln_notifications;
  end if;
end;
$$;

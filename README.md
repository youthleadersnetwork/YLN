# YLN Enhanced Website — Supabase-connected build

## What's connected
- React + Vite frontend configured with the Supabase JavaScript client.
- Membership applications insert into `public.yln_members`.
- Contact enquiries insert into `public.yln_messages`.
- Published announcements load from `public.yln_announcements`.

## Setup
1. Install dependencies: `npm install`
2. `.env.local` is prefilled with the supplied Supabase Project URL and publishable key. Keep it private and do not commit it.
3. In Supabase SQL Editor, run `supabase-setup.sql` only if the three `yln_*` tables do not already exist. If your existing tables use different names or columns, adapt the app queries to your schema instead of running duplicate tables.
4. Start locally: `npm run dev`
5. Build: `npm run build`

## Important security boundary
The publishable key is designed for frontend use. Row Level Security controls database access. This build allows public form submissions and public reading of published announcements; it does not expose private member/message records. The current Admin screen is intentionally not enabled for database writes. Before using admin review, message viewing, publishing or deletion in production, add Supabase Auth for administrators and authenticated-only RLS policies. Never put a Supabase secret/service-role key in this frontend.

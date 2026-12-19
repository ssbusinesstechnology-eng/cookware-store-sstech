-- 010: leads (trade quote requests, contact and newsletter sign-ups).
-- Anyone may submit a lead; nobody but staff can read or change them.

create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null default 'quote' check (kind in ('quote', 'contact', 'newsletter')),
  name          text not null check (char_length(name) between 2 and 120),
  business_name text check (char_length(business_name) <= 160),
  phone         text not null check (char_length(phone) between 7 and 20),
  email         text check (char_length(email) <= 160),
  message       text check (char_length(message) <= 2000),
  items         jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 50),
  status        text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'won', 'lost')),
  staff_note    text check (char_length(staff_note) <= 1000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists leads_status_idx on public.leads (status, created_at desc);

create trigger leads_set_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

alter table public.leads enable row level security;

revoke all on public.leads from anon, authenticated;
grant insert (kind, name, business_name, phone, email, message, items) on public.leads to anon, authenticated;
grant select on public.leads to authenticated;
grant update (status, staff_note) on public.leads to authenticated;

create policy "Anyone can send a lead"
  on public.leads for insert
  to anon, authenticated
  with check (status = 'new');

create policy "Staff can read leads"
  on public.leads for select
  to authenticated
  using (public.is_staff());

create policy "Staff can update leads"
  on public.leads for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- 006: wishlist and saved addresses. Each user sees and changes only their own rows.

create table if not exists public.wishlist (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.user_addresses (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  full_name      text not null,
  phone          text,
  address_line1  text not null,
  address_line2  text,
  city           text not null,
  state          text,
  postal_code    text,
  country        text not null default 'Kenya',
  is_default     boolean not null default false,
  created_at     timestamptz not null default now()
);

create index if not exists user_addresses_user_idx on public.user_addresses (user_id);
-- At most one default address per user.
create unique index if not exists user_addresses_one_default_idx
  on public.user_addresses (user_id) where is_default;

alter table public.wishlist enable row level security;
alter table public.user_addresses enable row level security;

create policy "Users manage own wishlist"
  on public.wishlist for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users manage own addresses"
  on public.user_addresses for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

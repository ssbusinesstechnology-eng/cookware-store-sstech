-- 004: products. Anyone can browse; only staff can change the catalogue.

create table if not exists public.products (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  description          text,
  price                numeric(12, 2) not null check (price >= 0),
  category_slug        text not null default 'cookware',
  image_url            text,
  image_urls           text[] not null default '{}',
  in_stock             boolean not null default true,
  stock_quantity       integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold  integer not null default 5 check (low_stock_threshold >= 0),
  discount             integer not null default 0 check (discount between 0 and 100),
  trending             boolean not null default false,
  tags                 text[] not null default '{}',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category_slug);
create index if not exists products_trending_idx on public.products (trending) where trending;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

create policy "Anyone can view products"
  on public.products for select
  to anon, authenticated
  using (true);

create policy "Staff can add products"
  on public.products for insert
  to authenticated
  with check (public.is_staff());

create policy "Staff can update products"
  on public.products for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Staff can delete products"
  on public.products for delete
  to authenticated
  using (public.is_staff());

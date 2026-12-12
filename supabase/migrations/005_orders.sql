-- 005: orders and order items.
-- Browsers cannot create or edit orders directly. Orders are created by a
-- server-side function (added in the order-flow change) that takes prices
-- from the products table, so a customer cannot set their own price or mark
-- an order as paid. Customers can read their own orders; staff can read all
-- orders and change the fulfilment status only.

create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  order_ref         text not null unique,            -- e.g. ORD-1734000000000, also used by M-Pesa
  user_id           uuid references public.buyers (id) on delete set null,
  customer_name     text not null,
  customer_email    text,
  customer_phone    text not null,
  delivery_address  text not null,
  payment_method    text not null check (payment_method in ('mpesa', 'card', 'cash_on_delivery')),
  payment_status    text not null default 'pending'
                    check (payment_status in ('pending', 'paid', 'failed', 'cancelled')),
  status            text not null default 'pending'
                    check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  total_amount      numeric(12, 2) not null check (total_amount >= 0),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders (id) on delete cascade,
  product_id         uuid references public.products (id) on delete set null,
  product_name       text not null,       -- copied at purchase time so history survives product edits
  product_image_url  text,
  quantity           integer not null check (quantity > 0),
  price              numeric(12, 2) not null check (price >= 0),   -- unit price at purchase time
  created_at         timestamptz not null default now()
);

create index if not exists order_items_order_idx on public.order_items (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Defence in depth: no direct writes from the browser roles.
revoke insert, delete on public.orders from anon, authenticated;
revoke insert, update, delete on public.order_items from anon, authenticated;
revoke update on public.orders from anon, authenticated;
grant update (status) on public.orders to authenticated;

create policy "Customers can view own orders"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());

create policy "Staff can view all orders"
  on public.orders for select
  to authenticated
  using (public.is_staff());

create policy "Staff can update order status"
  on public.orders for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Customers can view own order items"
  on public.order_items for select
  to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = auth.uid()
  ));

create policy "Staff can view all order items"
  on public.order_items for select
  to authenticated
  using (public.is_staff());

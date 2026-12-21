-- 011: order notification log (prevents duplicate messages) and public order tracking.

create table if not exists public.order_notifications (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  event      text not null,                 -- placed, paid, status:shipped, ...
  channels   text[] not null default '{}',  -- which channels delivered: email, sms
  created_at timestamptz not null default now(),
  unique (order_id, event)
);

alter table public.order_notifications enable row level security;
revoke all on public.order_notifications from anon, authenticated;
-- Only the server (service role) writes here; staff may read it.
grant select on public.order_notifications to authenticated;
create policy "Staff can read notification log"
  on public.order_notifications for select to authenticated
  using (public.is_staff());

-- Public tracking: needs the order reference AND the phone number used on the order.
-- Returns only status, never the address or contact details.
create or replace function public.track_order(p_ref text, p_phone text)
returns table (
  order_ref text,
  status text,
  payment_status text,
  total_amount numeric,
  created_at timestamptz,
  items jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_digits text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9);
begin
  if char_length(coalesce(p_ref, '')) < 8 or char_length(v_digits) < 9 then
    return;
  end if;
  return query
    select o.order_ref, o.status, o.payment_status, o.total_amount, o.created_at,
           coalesce((select jsonb_agg(jsonb_build_object('name', i.product_name, 'quantity', i.quantity))
                     from public.order_items i where i.order_id = o.id), '[]'::jsonb)
    from public.orders o
    where upper(o.order_ref) = upper(trim(p_ref))
      and right(regexp_replace(o.customer_phone, '\D', '', 'g'), 9) = v_digits;
end;
$$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;

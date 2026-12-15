-- 009: the order flow.
--
--  1. Explicit table permissions, so the migrations work whether or not the
--     "grant API access to new tables automatically" box was ticked.
--  2. Two extra order columns that let staff see orders needing attention.
--  3. place_order()           - signed-in customers create an order. Prices come
--                               from the products table, never from the browser.
--  4. confirm_order_payment() - called only by the M-Pesa callback (service role).
--                               Marks the order paid and takes stock.
--  5. fail_order_payment()    - called only by the M-Pesa callback (service role).
--
-- Delivery is free and card payments are not offered, so an order total is
-- simply the sum of price x quantity, in whole shillings. (The products
-- "discount" column is not applied anywhere in the shop yet, so it is not
-- applied here either; the order total always matches what the cart shows.)

-- ---------------------------------------------------------------------------
-- 1. Explicit grants (row-level security still decides which rows are visible)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update                 on public.buyers             to authenticated;
grant select, insert, update, delete         on public.employees          to authenticated;
grant select                                 on public.products           to anon;
grant select, insert, update, delete         on public.products           to authenticated;
grant select                                 on public.orders             to authenticated;
grant select                                 on public.order_items        to authenticated;
grant select                                 on public.mpesa_transactions to authenticated;
grant select, insert, update, delete         on public.wishlist           to authenticated;
grant select, insert, update, delete         on public.user_addresses     to authenticated;

-- The server-side role used by Edge Functions.
grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- 2. Orders that need a person to look at them
-- ---------------------------------------------------------------------------

alter table public.orders
  add column if not exists needs_review boolean not null default false,
  add column if not exists review_note  text;

-- Staff may change the fulfilment status and clear the review flag; nothing else.
revoke update on public.orders from anon, authenticated;
grant update (status, needs_review) on public.orders to authenticated;

-- ---------------------------------------------------------------------------
-- 3. place_order
-- ---------------------------------------------------------------------------

create or replace function public.place_order(
  p_items    jsonb,
  p_name     text,
  p_phone    text,
  p_address  text
)
returns table (order_id uuid, order_ref text, total_amount numeric)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid     uuid := auth.uid();
  v_email   text;
  v_name    text := btrim(coalesce(p_name, ''));
  v_phone   text := regexp_replace(coalesce(p_phone, ''), '[\s-]', '', 'g');
  v_address text := btrim(coalesce(p_address, ''));
  v_order   uuid;
  v_ref     text;
  v_total   numeric := 0;
  v_line    record;
  v_attempt integer := 0;
begin
  if v_uid is null then
    raise exception 'Please sign in to place an order' using errcode = '28000';
  end if;

  if v_name = '' or length(v_name) > 100 then
    raise exception 'Please enter your name' using errcode = '22023';
  end if;
  if v_phone !~ '^(\+?254|0)[17][0-9]{8}$' then
    raise exception 'Please enter a valid phone number (e.g. 0712345678)' using errcode = '22023';
  end if;
  if length(v_address) < 5 or length(v_address) > 500 then
    raise exception 'Please enter your delivery address' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Your cart is empty' using errcode = '22023';
  end if;

  -- Customers are linked to a buyers row; create it if they have never used
  -- the buyer login on this site.
  select u.email into v_email from auth.users u where u.id = v_uid;
  insert into public.buyers (id, name, email)
  values (v_uid, v_name, coalesce(v_email, ''))
  on conflict (id) do nothing;

  -- Merge repeated products, validate each line, and price it from the catalogue.
  create temporary table if not exists _place_order_lines (
    product_id uuid, quantity integer, name text, image_url text, unit_price numeric
  ) on commit drop;
  truncate _place_order_lines;

  begin
    insert into _place_order_lines (product_id, quantity)
    select (e ->> 'product_id')::uuid, sum((e ->> 'quantity')::integer)
    from jsonb_array_elements(p_items) e
    group by 1;
  exception when others then
    raise exception 'Your cart has an invalid item' using errcode = '22023';
  end;

  for v_line in
    select l.product_id, l.quantity, p.name, p.image_url, p.price, p.in_stock, p.stock_quantity
    from _place_order_lines l
    left join public.products p on p.id = l.product_id
    order by l.product_id
  loop
    if v_line.quantity is null or v_line.quantity < 1 or v_line.quantity > 100 then
      raise exception 'Invalid quantity in your cart' using errcode = '22023';
    end if;
    if v_line.name is null then
      raise exception 'An item in your cart is no longer available' using errcode = '22023';
    end if;
    if not v_line.in_stock or v_line.stock_quantity < v_line.quantity then
      raise exception '% is out of stock or has fewer than % left', v_line.name, v_line.quantity
        using errcode = '22023';
    end if;

    update _place_order_lines
       set name = v_line.name,
           image_url = v_line.image_url,
           unit_price = round(v_line.price, 0)
     where product_id = v_line.product_id;
    v_total := v_total + round(v_line.price, 0) * v_line.quantity;
  end loop;

  if v_total <= 0 then
    raise exception 'Your cart total is not valid' using errcode = '22023';
  end if;

  -- Human-friendly reference, retried in the unlikely event of a clash.
  loop
    v_ref := 'ORD-' || to_char(now() at time zone 'Africa/Nairobi', 'YYMMDD') || '-' ||
             upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    begin
      insert into public.orders (
        order_ref, user_id, customer_name, customer_email, customer_phone,
        delivery_address, payment_method, total_amount
      ) values (
        v_ref, v_uid, v_name, v_email, v_phone, v_address, 'mpesa', v_total
      ) returning id into v_order;
      exit;
    exception when unique_violation then
      v_attempt := v_attempt + 1;
      if v_attempt > 5 then raise; end if;
    end;
  end loop;

  insert into public.order_items (order_id, product_id, product_name, product_image_url, quantity, price)
  select v_order, product_id, name, image_url, quantity, unit_price
  from _place_order_lines;

  return query select v_order, v_ref, v_total;
end;
$$;

revoke all on function public.place_order(jsonb, text, text, text) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. confirm_order_payment  (service role only)
-- ---------------------------------------------------------------------------

create or replace function public.confirm_order_payment(
  p_order_ref text,
  p_receipt   text,
  p_amount    numeric
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order  public.orders%rowtype;
  v_item   record;
  v_stock  integer;
  v_notes  text[] := '{}';
begin
  select * into v_order from public.orders where order_ref = p_order_ref for update;
  if not found then
    return 'order_not_found';
  end if;

  if v_order.payment_status = 'paid' then
    return 'already_paid';          -- the callback can be delivered twice
  end if;

  -- Money arrived but not the right amount: do not mark it paid, ask a person.
  if p_amount is null or p_amount < v_order.total_amount then
    update public.orders
       set needs_review = true,
           review_note = concat_ws(E'\n', review_note,
             format('M-Pesa receipt %s was for KES %s but the order total is KES %s. Not marked as paid.',
                    coalesce(p_receipt, '?'), coalesce(p_amount::text, '?'), v_order.total_amount))
     where id = v_order.id;
    return 'amount_mismatch';
  end if;

  -- Take stock for each line. Never go below zero; flag any shortfall.
  for v_item in
    select oi.product_name, oi.quantity, oi.product_id
    from public.order_items oi
    where oi.order_id = v_order.id and oi.product_id is not null
    order by oi.product_id
  loop
    select stock_quantity into v_stock from public.products
     where id = v_item.product_id for update;
    if not found then
      v_notes := v_notes || format('%s no longer exists in the catalogue.', v_item.product_name);
      continue;
    end if;
    if v_stock < v_item.quantity then
      v_notes := v_notes || format('Short on %s: customer paid for %s, only %s were in stock.',
                                   v_item.product_name, v_item.quantity, v_stock);
    end if;
    update public.products
       set stock_quantity = greatest(0, stock_quantity - v_item.quantity),
           in_stock = greatest(0, stock_quantity - v_item.quantity) > 0
     where id = v_item.product_id;
  end loop;

  if v_order.status = 'cancelled' then
    v_notes := v_notes || 'Payment arrived for an order that was already cancelled. Refund or reinstate it.';
  end if;

  update public.orders
     set payment_status = 'paid',
         status = case when status = 'pending' then 'processing' else status end,
         needs_review = needs_review or cardinality(v_notes) > 0,
         review_note = case when cardinality(v_notes) > 0
                            then concat_ws(E'\n', review_note, array_to_string(v_notes, E'\n'))
                            else review_note end
   where id = v_order.id;

  return case when cardinality(v_notes) > 0 then 'paid_needs_review' else 'paid' end;
end;
$$;

revoke all on function public.confirm_order_payment(text, text, numeric) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(text, text, numeric) to service_role;

-- ---------------------------------------------------------------------------
-- 5. fail_order_payment  (service role only)
-- ---------------------------------------------------------------------------

create or replace function public.fail_order_payment(
  p_order_ref text,
  p_cancelled boolean default false
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  -- Only a still-pending payment can fail; a paid order is never undone here.
  update public.orders
     set payment_status = case when p_cancelled then 'cancelled' else 'failed' end
   where order_ref = p_order_ref and payment_status = 'pending';
  get diagnostics v_updated = row_count;
  return case when v_updated > 0 then 'marked' else 'unchanged' end;
end;
$$;

revoke all on function public.fail_order_payment(text, boolean) from public, anon, authenticated;
grant execute on function public.fail_order_payment(text, boolean) to service_role;

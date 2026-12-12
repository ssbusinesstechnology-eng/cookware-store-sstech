-- 008: replace the admin email that was hard-coded in the M-Pesa policy with
-- the employees-based check, and let staff read buyer names for the orders screen.

drop policy if exists "Admin can view all transactions" on public.mpesa_transactions;

create policy "Staff can view all transactions"
  on public.mpesa_transactions for select
  to authenticated
  using (public.is_staff());

create policy "Staff can read buyers"
  on public.buyers for select
  to authenticated
  using (public.is_staff());

-- Links a payment to its order (mpesa_transactions.order_id holds orders.order_ref).
create index if not exists mpesa_transactions_order_idx
  on public.mpesa_transactions (order_id);

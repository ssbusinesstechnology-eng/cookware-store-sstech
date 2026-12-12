-- 003: employees table and the helper functions the security rules rely on.
-- Staff access is decided here, in the database, not in the browser.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.employees (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null,
  email       text not null,
  phone       text,
  department  text not null default 'sales'
              check (department in ('sales', 'warehouse', 'delivery', 'support', 'admin')),
  created_at  timestamptz not null default now()
);

create unique index if not exists employees_email_lower_key
  on public.employees (lower(email));

-- True when the signed-in user has a confirmed email that is listed in employees.
-- The confirmed-email check stops someone registering with a staff address
-- they do not own.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.employees e
    join auth.users u on lower(u.email) = lower(e.email)
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
  );
$$;

-- True for staff whose department is 'admin' (can manage employees).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.employees e
    join auth.users u on lower(u.email) = lower(e.email)
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and e.department = 'admin'
  );
$$;

revoke all on function public.is_staff() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.is_staff() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

alter table public.employees enable row level security;

-- A signed-in user can see their own employee row; staff can see everyone.
create policy "Users can read own employee row"
  on public.employees for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create policy "Staff can read all employees"
  on public.employees for select
  to authenticated
  using (public.is_staff());

-- Only admins manage the employee list.
create policy "Admins can add employees"
  on public.employees for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update employees"
  on public.employees for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete employees"
  on public.employees for delete
  to authenticated
  using (public.is_admin());

-- Run this ONCE in the Supabase SQL Editor after the migrations, to create the
-- first admin. Replace the name and email with the real owner. The owner must
-- register on the site with this email and confirm it before admin access works.
-- After that, the owner can add other employees from the admin panel.

insert into public.employees (full_name, email, department)
values ('Owner Name', 'owner@example.com', 'admin')
on conflict do nothing;

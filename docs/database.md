# Database setup

All database changes live in `supabase/migrations/`, numbered in the order they must run.

| File | What it creates |
| --- | --- |
| 001 | `buyers` (customer profiles) |
| 002 | `mpesa_transactions` (payment records written by the M-Pesa functions) |
| 003 | `employees`, plus `is_staff()` and `is_admin()` used by the security rules |
| 004 | `products` |
| 005 | `orders` and `order_items` |
| 006 | `wishlist` and `user_addresses` |
| 007 | `product-images` storage bucket |
| 008 | Staff access to payments and buyers; replaces the admin email that was hard-coded in 002 |

## How to apply

**Supabase dashboard:** open SQL Editor, then paste and run each file in order, 001 to 008.
**Supabase CLI:** `supabase link --project-ref <ref>` then `supabase db push`.

Run them on a fresh project once. Do not edit a file that has already been applied; add a new numbered file instead.

## First admin (required once)

Nobody can use the admin panel until an admin exists. After the migrations, edit and run
`supabase/seeds/first_admin.example.sql` with the owner's real name and email. The owner then
registers on the site with that email and confirms it from the confirmation email.
Admins can add other employees from the admin panel.

Staff access needs a **confirmed** email address, so keep "Confirm email" switched on in
Supabase under Authentication.

## Who can do what

| | Visitor | Customer | Staff | Admin |
| --- | --- | --- | --- | --- |
| View products | yes | yes | yes | yes |
| Add, edit, delete products and upload images | no | no | yes | yes |
| View orders | no | own only | all | all |
| Change order status | no | no | yes | yes |
| Create orders | no | no | no | no |
| Wishlist and addresses | no | own only | own only | own only |
| View employees | no | no | yes | yes |
| Add or remove employees | no | no | no | yes |

Orders are not created from the browser. A server-side function creates them (added in the
order-flow change) so prices come from the products table and a customer cannot mark their own
order as paid. Payments are written only by the M-Pesa functions using the service role.

## Tested

These rules were run against Postgres 16 with Supabase's `auth.uid()`, `auth.jwt()` and storage
tables stood in (44 checks, all passing). They have not yet been run on a real Supabase project.

## Follow-ups for the front end (next changes)

- Login checks the `employees` table before signing in; that now needs to happen after sign-in.
- The admin order status list needs a "Pending" option (new orders start as `pending`).
- Order history should fall back to `product_name` and `product_image_url` when a product was deleted.
- Remove the hard-coded admin email from the front end and read staff status from `employees`.

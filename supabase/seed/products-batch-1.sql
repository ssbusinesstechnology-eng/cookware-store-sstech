-- Product batch 1 (from the client's WhatsApp list).
-- Run once in the Supabase SQL Editor. Safe to re-run: skips names that already exist.
-- Stock is set to 50 as a placeholder. Edit real quantities in the admin panel.
-- Images are served by the website itself from /products/.

insert into public.products (name, description, price, category_slug, image_url, image_urls, in_stock, stock_quantity)
select v.name, v.description, v.price, v.category_slug, v.image_url, array[v.image_url], true, 50
from (values
  ('8pc Porcelain Tea Set (Pink & White)',
   'Elevate your tea time. An elegant ceramic tea set with 1 tray, 1 teapot and 6 cups with heart-shaped handles, perfect for hosting family and guests. Timeless design and a glossy finish.',
   6500, 'cups', '/products/porcelain-tea-set-pink.jpg'),
  ('8pc Porcelain Tea Set (White & Gold)',
   'Elevate your tea time. An elegant white and gold ceramic tea set with 1 tray, 1 teapot and 6 cups with heart-shaped handles, perfect for hosting family and guests. Timeless design, glossy finish and gold trim that adds a touch of luxury.',
   6500, 'cups', '/products/porcelain-tea-set-white-gold.jpg'),
  ('Over The Shelf Hook Tie',
   'Stainless steel over-the-shelf hook rack in white or black. Strong, durable and rust-proof. Hang mugs, utensils and more under your shelf.',
   300, 'kitchenaccesories', '/products/over-shelf-hook.jpg'),
  ('25pc Silver Designer Cutlery Set',
   'Stylish and elegant silver cutlery set with a beautiful display stand. Perfect for everyday dining and special occasions, and a lovely gift.',
   2500, 'kitchenaccesories', '/products/cutlery-set-25pc.jpg'),
  ('24pc Ceramic Dotted Dinner Set',
   'White ceramic dinner set with a dotted rim. Includes 11" dinner plates, 8" side plates, 6" bowls and 300ml cups.',
   4900, 'plates', '/products/dotted-dinner-set-24pc.jpg'),
  ('Plastic Juice Dispenser 3.5L',
   '3.5L beverage dispenser with lid, faucet and stand. Great for parties, juice, water and iced drinks. Size: 10.04" L x 9.84" H x 4.92" W.',
   1300, 'fancyplastic', '/products/juice-dispenser-3-5l.jpg')
) as v(name, description, price, category_slug, image_url)
where not exists (select 1 from public.products p where p.name = v.name);

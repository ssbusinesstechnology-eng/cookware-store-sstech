-- Product batch 2 (from the client's Instagram / shop photos).
-- Run once in the Supabase SQL Editor. Safe to re-run: skips names that already exist.
-- Stock is set to 50 as a placeholder. Edit real quantities in the admin panel.
-- Images are served by the website itself from /products/.
-- Sizes are written exactly as the client sent them. Confirm the fish bowl sizes with him.

insert into public.products (name, description, price, category_slug, image_url, image_urls, in_stock, stock_quantity)
select v.name, v.description, v.price, v.category_slug, v.images[1], v.images, true, 50
from (values
  ('Glass Fish Bowl / Bubble Vase, Big',
   'Clear glass bubble vase and centrepiece. Lovely as a table centrepiece, a flower vase or a fish bowl. Size: 15cm by 63cm.',
   1800, 'decor', array['/products/glass-fish-bowl-big.jpg']),
  ('Glass Fish Bowl / Bubble Vase, Medium',
   'Clear glass bubble vase and centrepiece. Lovely as a table centrepiece, a flower vase or a fish bowl. Size: 11cm by 47cm.',
   1300, 'decor', array['/products/glass-fish-bowl-medium.jpg']),
  ('Glass Fish Bowl / Bubble Vase, Small',
   'Clear glass bubble vase and centrepiece. Lovely as a table centrepiece, a flower vase or a fish bowl. Size: 8cm by 38cm.',
   600, 'decor', array['/products/glass-fish-bowl-small.jpg']),
  ('Polycarbonate Champagne Glass',
   'Shatter-resistant polycarbonate champagne glass. Holds 190ml and weighs 129g. Size: 5cm x 8cm x 24cm. Good for parties, pools, hotels and events.',
   600, 'glasses', array['/products/champagne-glass-polycarbonate.jpg']),
  ('Leak-Proof Insulated Flask with Handle, 1.2L',
   'Stainless steel, vacuum insulated 1.2L flask with a leak-proof lid and carry handle. Keeps drinks hot or cold for hours. Colours: blue, pink, peach, black, white and purple. Branding friendly: ask us about logo printing for your business or event.',
   1500, 'flaskbottles', array['/products/insulated-flask-1-2l.jpg', '/products/insulated-flask-1-2l-shop.jpg']),
  ('Gold Detailed Ceramic Bowls, Set of 6',
   'Set of six white ceramic bowls with detailed gold trim. Size: 6 inch each. Lovely for serving, snacks, desserts and gifting.',
   2400, 'plates', array['/products/gold-bowls-set-of-6.jpg', '/products/gold-bowls-set-of-6-shop.jpg']),
  ('Round Ceramic Salt Shaker',
   'White ceramic salt shaker, round. Size: 4cm x 6.5cm x 4cm.',
   200, 'saltshakers', array['/products/ceramic-salt-shaker.jpg'])
) as v(name, description, price, category_slug, images)
where not exists (select 1 from public.products p where p.name = v.name);

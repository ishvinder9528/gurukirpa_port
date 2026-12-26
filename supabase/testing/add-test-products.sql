-- TEST PRODUCTS ONLY. Made-up names, prices and stock, using the demo photos.
-- Run remove-test-products.sql before the shop goes live. Safe to run twice.
begin;

with new_products as (
  insert into public.products (slug, name, category_slug, description, fabric, stitching, price, sale_price, visible, featured) values
    ('test-one-rupee', 'TEST One Rupee Shawl', 'stoles-shawls', 'Test product for trying a real UPI payment. Not for sale.', 'Wool', null, 1, null, true, true),
    ('test-red-suit', 'TEST Red Woollen Suit', 'woollen-suits', 'Test product. Not for sale.', 'Wool', 'stitched', 2499, 2249, true, true),
    ('test-lilac-suit', 'TEST Lilac Suit Fabric', 'suits', 'Test product. Not for sale.', 'Cotton', 'unstitched', 1499, null, true, false),
    ('test-pink-gown', 'TEST Pink Gown', 'gowns', 'Test product. Not for sale.', 'Net', 'stitched', 3999, 3599, true, true),
    ('test-sharara', 'TEST Sharara Set', 'sharara-sets', 'Test product. Not for sale.', 'Silk', 'stitched', 3299, null, true, false),
    ('test-jeans', 'TEST Blue Jeans', 'jeans', 'Test product. Shows how sold out looks.', 'Denim', null, 999, null, true, false)
  on conflict (slug) do nothing
  returning id, slug, category_slug
), photos as (
  insert into public.product_images (product_id, path, sort)
  select id, '/images/categories/' || category_slug || '.jpg', 0 from new_products
)
insert into public.product_variants (product_id, size, colour, stock)
select p.id, v.size, v.colour, v.stock
from new_products p
join (values
  ('test-one-rupee', 'Free Size', 'Maroon', 10),
  ('test-red-suit', 'M', 'Red', 5), ('test-red-suit', 'L', 'Red', 3), ('test-red-suit', 'XL', 'Red', 0),
  ('test-lilac-suit', '', 'Lilac', 8),
  ('test-pink-gown', 'S', 'Pink', 2), ('test-pink-gown', 'M', 'Pink', 4),
  ('test-sharara', 'M', 'Rose', 6), ('test-sharara', 'L', 'Rose', 6),
  ('test-jeans', '30', 'Blue', 0), ('test-jeans', '32', 'Blue', 0)
) as v (slug, size, colour, stock) on v.slug = p.slug;

commit;

select name, price, sale_price from public.products where slug like 'test-%' order by price;

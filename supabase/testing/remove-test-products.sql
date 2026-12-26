-- Removes only the products made by add-test-products.sql. Orders placed with them stay in the order list.
delete from public.products
where slug in ('test-one-rupee', 'test-red-suit', 'test-lilac-suit', 'test-pink-gown', 'test-sharara', 'test-jeans')
returning name;

-- Development only. Deliberately NOT automatic. No users, passwords or opening stock.
insert into public.brands(name) values ('Cacy'),('Bata') on conflict do nothing;
insert into public.colors(name) values ('Negro'),('Blanco'),('Azul') on conflict do nothing;
insert into public.sizes(system,label,numeric_value) select 'EU',n::text,n from generate_series(35,45) n on conflict do nothing;
insert into public.products(origin,brand_id,color_id,size_id,min_stock)
select 'nacional',b.id,c.id,s.id,2 from public.brands b cross join public.colors c cross join public.sizes s
where b.name='Cacy' and c.name='Negro' and s.label in ('38','39','40') on conflict do nothing;

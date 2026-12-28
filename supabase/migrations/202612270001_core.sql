-- Fresh Supabase project. No privileged key is needed by the browser.
create schema if not exists private;
revoke all on schema private from public;
revoke create on schema public from public,anon,authenticated;
create type public.app_role as enum ('ADMINISTRADOR','PROPIETARIO','VENDEDOR');
create table public.profiles (
 id uuid primary key references auth.users(id), display_name text not null check(length(trim(display_name)) between 1 and 100),
 role public.app_role not null default 'VENDEDOR', active boolean not null default true
);
create table public.brands (id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 100), unique(name));
create unique index brands_normalized on public.brands (lower(regexp_replace(trim(name),'\s+',' ','g')));
create table public.colors (like public.brands including all);
create unique index colors_normalized on public.colors (lower(regexp_replace(trim(name),'\s+',' ','g')));
create table public.sizes (
 id uuid primary key default gen_random_uuid(), system text not null check(length(trim(system)) between 1 and 40),
 label text not null check(length(trim(label)) between 1 and 30), numeric_value numeric,
 unique(system,label)
);
create table public.settings (id boolean primary key default true check(id), max_size_distance numeric not null default 2 check(max_size_distance between 0 and 5));
insert into public.settings default values;
create table public.products (
 id uuid primary key default gen_random_uuid(), origin text not null check(origin in ('nacional','importada')),
 brand_id uuid not null references public.brands, color_id uuid not null references public.colors,
 size_id uuid not null references public.sizes, min_stock integer not null default 2 check(min_stock>=0),
 archived boolean not null default false, unique(origin,brand_id,color_id,size_id)
);
create table public.locations (id uuid primary key default gen_random_uuid(), name text not null unique check(name in ('Puesto','Almacén')));
insert into public.locations(name) values ('Puesto'),('Almacén');
create table public.inventory (
 product_id uuid not null references public.products, location_id uuid not null references public.locations,
 quantity integer not null default 0 check(quantity>=0), primary key(product_id,location_id)
);
create table public.operations (
 id uuid primary key default gen_random_uuid(), actor_id uuid not null references public.profiles,
 request_key uuid not null, payload jsonb not null, result jsonb, created_at timestamptz not null default now(), unique(actor_id,request_key)
);
create table public.sales (
 id uuid primary key default gen_random_uuid(), operation_id uuid not null unique references public.operations,
 seller_id uuid not null references public.profiles, status text not null default 'confirmada' check(status in ('confirmada','revertida')),
 created_at timestamptz not null default now(), reversed_by uuid references public.profiles, reversed_at timestamptz, reversal_reason text,
 check ((status='confirmada' and reversed_by is null and reversed_at is null) or (status='revertida' and reversed_by is not null and reversed_at is not null))
);
create table public.sale_items (
 id uuid primary key default gen_random_uuid(), sale_id uuid not null references public.sales,
 product_id uuid not null references public.products, location_id uuid not null references public.locations,
 quantity integer not null check(quantity>0)
);
create table public.suppliers (id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 150), contact text not null default '', archived boolean not null default false);
create table public.orders (
 id uuid primary key default gen_random_uuid(), supplier_id uuid not null references public.suppliers,
 status text not null default 'borrador' check(status in ('borrador','pendiente','parcial','recibido','cancelado')),
 created_by uuid not null references public.profiles, created_at timestamptz not null default now(), note text not null default ''
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders,
 product_id uuid not null references public.products, quantity integer not null check(quantity>0),
 received integer not null default 0 check(received>=0), unique(order_id,product_id)
);
create table public.package_templates (id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 100));
create table public.package_template_items (
 template_id uuid not null references public.package_templates, product_id uuid not null references public.products,
 quantity integer not null check(quantity>0), primary key(template_id,product_id)
);
create table public.stock_movements (
 id uuid primary key default gen_random_uuid(), operation_id uuid not null references public.operations,
 product_id uuid not null references public.products, location_id uuid not null references public.locations,
 delta integer not null check(delta<>0), kind text not null check(kind in ('apertura','ingreso','venta','traslado','ajuste','reversion','recepcion')),
 actor_id uuid not null references public.profiles, created_at timestamptz not null default now(),
 sale_item_id uuid references public.sale_items, order_item_id uuid references public.order_items, reason text not null default ''
);
create index movements_product_time on public.stock_movements(product_id,created_at desc);
create index movements_actor_time on public.stock_movements(actor_id,created_at desc);
create index sales_seller_time on public.sales(seller_id,created_at desc);
create index sale_items_sale on public.sale_items(sale_id);
create index orders_supplier on public.orders(supplier_id);
create index order_items_order on public.order_items(order_id);
create index order_items_product on public.order_items(product_id);
create index products_brand on public.products(brand_id);
create index products_color on public.products(color_id);
create index products_size on public.products(size_id);
create index inventory_location on public.inventory(location_id);

create function private.current_role() returns public.app_role language sql stable security definer set search_path='' as $$
 select role from public.profiles where id=auth.uid() and active
$$;
create function private.manager() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(private.current_role() in ('ADMINISTRADOR','PROPIETARIO'),false)
$$;
grant usage on schema private to authenticated;
grant execute on function private.current_role(), private.manager() to authenticated;

-- RLS covers every exposed table, including append-only audit and idempotency records.
do $$ declare t text; begin
 foreach t in array array['profiles','brands','colors','sizes','settings','products','locations','inventory','operations','sales','sale_items','suppliers','orders','order_items','package_templates','package_template_items','stock_movements'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
 end loop;
 foreach t in array array['brands','colors','sizes','settings','products','locations','inventory'] loop
  execute format('create policy read_active on public.%I for select to authenticated using (private.current_role() is not null)',t);
 end loop;
 foreach t in array array['suppliers','orders','order_items','package_templates','package_template_items'] loop
  execute format('create policy read_manager on public.%I for select to authenticated using (private.manager())',t);
 end loop;
end $$;
create policy read_profiles on public.profiles for select to authenticated using (private.current_role() is not null and (id=auth.uid() or private.manager()));
create policy read_operations on public.operations for select to authenticated using (private.current_role() is not null and (actor_id=auth.uid() or private.manager()));
create policy read_movements on public.stock_movements for select to authenticated using (private.current_role() is not null and (actor_id=auth.uid() or private.manager()));
create policy read_sales on public.sales for select to authenticated using (private.current_role() is not null and (seller_id=auth.uid() or private.manager()));
create policy read_sale_items on public.sale_items for select to authenticated using (exists(select 1 from public.sales s where s.id=sale_id));

create function private.delta(p_op uuid,p_product uuid,p_location uuid,p_delta integer,p_kind text,p_reason text default '',p_sale_item uuid default null,p_order_item uuid default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_delta=0 then raise exception 'Cantidad inválida'; end if;
 if not exists(select 1 from public.products where id=p_product and not archived) and p_kind<>'reversion' then raise exception 'Producto archivado o inexistente'; end if;
 insert into public.inventory(product_id,location_id) values(p_product,p_location) on conflict do nothing;
 update public.inventory set quantity=quantity+p_delta where product_id=p_product and location_id=p_location and quantity+p_delta>=0;
 if not found then raise exception 'Stock insuficiente'; end if;
 insert into public.stock_movements(operation_id,product_id,location_id,delta,kind,actor_id,reason,sale_item_id,order_item_id)
 values(p_op,p_product,p_location,p_delta,p_kind,auth.uid(),coalesce(p_reason,''),p_sale_item,p_order_item);
end $$;

create function public.execute_operation(p_key uuid,p_payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_role public.app_role; v_kind text:=p_payload->>'kind'; v_op uuid; v_previous public.operations%rowtype;
 v_product uuid; v_location uuid; v_to uuid; v_qty integer; v_id uuid; v_item uuid;
 v_row jsonb; v_sale public.sales%rowtype; v_order public.orders%rowtype; v_oi public.order_items%rowtype;
 v_result jsonb; v_reason text:=trim(coalesce(p_payload->>'reason',''));
begin
 if jsonb_typeof(p_payload->'items') is distinct from 'array' and v_kind in ('apertura','recepcion') then raise exception 'Se requiere una lista de productos'; end if;
 select role into v_role from public.profiles where id=auth.uid() and active for share;
 if v_role is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_key is null or p_payload is null or jsonb_typeof(p_payload)<>'object' then raise exception 'Solicitud inválida'; end if;
 if v_kind not in ('venta','traslado') and v_role='VENDEDOR' then raise exception 'Permisos insuficientes' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||p_key::text,0));
 select * into v_previous from public.operations where actor_id=auth.uid() and request_key=p_key;
 if found then
  if v_previous.payload<>p_payload then raise exception 'La clave ya pertenece a otra operación'; end if;
  return v_previous.result;
 end if;
 insert into public.operations(actor_id,request_key,payload) values(auth.uid(),p_key,p_payload) returning id into v_op;
 v_result:=jsonb_build_object('id',v_op);
 if v_kind in ('venta','traslado','ingreso','ajuste') then
  v_product:=(p_payload->>'product_id')::uuid; v_location:=(p_payload->>'location_id')::uuid;
  -- Cast through text rejects fractions rather than rounding them.
  v_qty:=(p_payload->>'quantity')::integer;
  if v_qty is null or v_qty=0 or (v_kind<>'ajuste' and v_qty<0) then raise exception 'Cantidad inválida'; end if;
  if v_kind='ajuste' and length(v_reason)<3 then raise exception 'Indica una justificación'; end if;
  if v_kind='venta' then
   insert into public.sales(operation_id,seller_id) values(v_op,auth.uid()) returning id into v_id;
   insert into public.sale_items(sale_id,product_id,location_id,quantity) values(v_id,v_product,v_location,v_qty) returning id into v_item;
   perform private.delta(v_op,v_product,v_location,-v_qty,'venta','',v_item);
   v_result:=jsonb_build_object('id',v_id);
  elsif v_kind='traslado' then
   v_to:=(p_payload->>'to_location_id')::uuid;
   if v_to=v_location or v_to is null then raise exception 'Selecciona ubicaciones diferentes'; end if;
   -- Identical lock order for opposing transfers avoids deadlocks.
   insert into public.inventory(product_id,location_id) select v_product,x from unnest(array[v_location,v_to]) x order by x on conflict do nothing;
   perform 1 from public.inventory where product_id=v_product and location_id in(v_location,v_to) order by location_id for update;
   perform private.delta(v_op,v_product,v_location,-v_qty,'traslado');
   perform private.delta(v_op,v_product,v_to,v_qty,'traslado');
  else
   perform private.delta(v_op,v_product,v_location,v_qty,v_kind,v_reason);
  end if;
 elsif v_kind='apertura' then
  if jsonb_array_length(p_payload->'items') not between 1 and 1000 then raise exception 'Carga entre 1 y 1000 filas'; end if;
  for v_row in select value from jsonb_array_elements(p_payload->'items') order by value->>'product_id',value->>'location_id' loop
   v_product:=(v_row->>'product_id')::uuid; v_location:=(v_row->>'location_id')::uuid; v_qty:=(v_row->>'quantity')::integer;
   insert into public.inventory(product_id,location_id) values(v_product,v_location) on conflict do nothing;
   perform 1 from public.inventory where product_id=v_product and location_id=v_location for update;
   if exists(select 1 from public.stock_movements where product_id=v_product and location_id=v_location) then raise exception 'La apertura requiere un producto y ubicación sin historial'; end if;
   if v_qty is null or v_qty<=0 then raise exception 'Cantidad inválida'; end if;
   perform private.delta(v_op,v_product,v_location,v_qty,'apertura');
  end loop;
 elsif v_kind='reversion' then
  if length(v_reason)<3 then raise exception 'Indica una justificación'; end if;
  select * into v_sale from public.sales where id=(p_payload->>'sale_id')::uuid for update;
  if not found or v_sale.status<>'confirmada' then raise exception 'Venta inexistente o ya revertida'; end if;
  for v_row in select to_jsonb(si) from public.sale_items si where sale_id=v_sale.id order by product_id,location_id loop
   perform private.delta(v_op,(v_row->>'product_id')::uuid,(v_row->>'location_id')::uuid,(v_row->>'quantity')::integer,'reversion',v_reason,(v_row->>'id')::uuid);
  end loop;
  update public.sales set status='revertida',reversed_by=auth.uid(),reversed_at=now(),reversal_reason=v_reason where id=v_sale.id;
 elsif v_kind='recepcion' then
  select * into v_order from public.orders where id=(p_payload->>'order_id')::uuid for update;
  if not found or v_order.status not in ('pendiente','parcial') then raise exception 'Pedido no disponible para recepción'; end if;
  if jsonb_array_length(p_payload->'items') not between 1 and 500 then raise exception 'Recepción vacía o demasiado grande'; end if;
  v_location:=(p_payload->>'location_id')::uuid;
  for v_row in select value from jsonb_array_elements(p_payload->'items') order by value->>'product_id' loop
   select * into v_oi from public.order_items where order_id=v_order.id and product_id=(v_row->>'product_id')::uuid for update;
   if not found then raise exception 'Producto fuera del pedido'; end if;
   v_qty:=(v_row->>'quantity')::integer;
   if v_qty is null or v_qty<=0 then raise exception 'Cantidad inválida'; end if;
   if v_oi.received+v_qty>v_oi.quantity and (coalesce((p_payload->>'confirm_difference')::boolean,false)=false or length(v_reason)<3) then raise exception 'Confirma el excedente e indica el motivo'; end if;
   perform private.delta(v_op,v_oi.product_id,v_location,v_qty,'recepcion',v_reason,null,v_oi.id);
   update public.order_items set received=received+v_qty where id=v_oi.id;
  end loop;
  update public.orders set status=case when exists(select 1 from public.order_items where order_id=v_order.id and received<quantity) then 'parcial' else 'recibido' end where id=v_order.id;
 else
  raise exception 'Operación desconocida';
 end if;
 update public.operations set result=v_result where id=v_op;
 return v_result;
end $$;

-- All catalog/order writes are authorized and idempotent as well.
create function public.manage(p_key uuid,p_payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_role public.app_role; v_kind text:=p_payload->>'kind'; v_id uuid; v_op uuid; v_prev public.operations%rowtype; v_row jsonb; v_order public.orders%rowtype; v_name text; v_result jsonb;
begin
 if jsonb_typeof(p_payload->'items') is distinct from 'array' and v_kind in ('pedido','paquete') then raise exception 'Se requiere una lista de productos'; end if;
 select role into v_role from public.profiles where id=auth.uid() and active for share;
 if v_role is null or v_role='VENDEDOR' then raise exception 'Permisos insuficientes' using errcode='42501'; end if;
 if p_key is null or p_payload is null then raise exception 'Solicitud inválida'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||p_key::text,0));
 select * into v_prev from public.operations where actor_id=auth.uid() and request_key=p_key;
 if found then if v_prev.payload<>p_payload then raise exception 'La clave ya pertenece a otra operación'; end if; return v_prev.result; end if;
 insert into public.operations(actor_id,request_key,payload) values(auth.uid(),p_key,p_payload) returning id into v_op;
 v_id:=coalesce(nullif(p_payload->>'id','')::uuid,gen_random_uuid());
 v_name:=regexp_replace(trim(p_payload->>'name'),'\s+',' ','g');
 if v_kind='marca' then
  insert into public.brands(id,name) values(v_id,v_name) on conflict(id) do update set name=excluded.name;
 elsif v_kind='color' then
  insert into public.colors(id,name) values(v_id,v_name) on conflict(id) do update set name=excluded.name;
 elsif v_kind='talla' then
  insert into public.sizes(id,system,label,numeric_value) values(v_id,upper(trim(p_payload->>'system')),trim(p_payload->>'label'),nullif(p_payload->>'numeric_value','')::numeric)
  on conflict(id) do update set system=excluded.system,label=excluded.label,numeric_value=excluded.numeric_value;
 elsif v_kind='producto' then
  insert into public.products(id,origin,brand_id,color_id,size_id,min_stock,archived)
  values(v_id,p_payload->>'origin',(p_payload->>'brand_id')::uuid,(p_payload->>'color_id')::uuid,(p_payload->>'size_id')::uuid,(p_payload->>'min_stock')::integer,coalesce((p_payload->>'archived')::boolean,false))
  on conflict(id) do update set origin=excluded.origin,brand_id=excluded.brand_id,color_id=excluded.color_id,size_id=excluded.size_id,min_stock=excluded.min_stock,archived=excluded.archived;
 elsif v_kind='proveedor' then
  insert into public.suppliers(id,name,contact,archived) values(v_id,v_name,coalesce(p_payload->>'contact',''),coalesce((p_payload->>'archived')::boolean,false))
  on conflict(id) do update set name=excluded.name,contact=excluded.contact,archived=excluded.archived;
 elsif v_kind='paquete' then
  insert into public.package_templates(id,name) values(v_id,v_name) on conflict(id) do update set name=excluded.name;
  delete from public.package_template_items where template_id=v_id;
  if jsonb_array_length(p_payload->'items') not between 1 and 100 then raise exception 'Paquete vacío o demasiado grande'; end if;
  for v_row in select value from jsonb_array_elements(p_payload->'items') loop
   insert into public.package_template_items(template_id,product_id,quantity) values(v_id,(v_row->>'product_id')::uuid,(v_row->>'quantity')::integer);
  end loop;
 elsif v_kind='pedido' then
  if jsonb_array_length(p_payload->'items') not between 1 and 500 then raise exception 'Pedido vacío o demasiado grande'; end if;
  if coalesce(p_payload->>'status','borrador') not in ('borrador','pendiente') then raise exception 'Estado inicial inválido'; end if;
  insert into public.orders(id,supplier_id,created_by,note,status) values(v_id,(p_payload->>'supplier_id')::uuid,auth.uid(),coalesce(p_payload->>'note',''),coalesce(p_payload->>'status','borrador'));
  for v_row in select value from jsonb_array_elements(p_payload->'items') loop
   if not exists(select 1 from public.products where id=(v_row->>'product_id')::uuid and not archived) then raise exception 'Producto archivado o inexistente'; end if;
   insert into public.order_items(order_id,product_id,quantity) values(v_id,(v_row->>'product_id')::uuid,(v_row->>'quantity')::integer);
  end loop;
 elsif v_kind='estado_pedido' then
  select * into v_order from public.orders where id=v_id for update;
  if not found then raise exception 'Pedido inexistente'; end if;
  if (v_order.status='borrador' and p_payload->>'status' in ('pendiente','cancelado')) or (v_order.status='pendiente' and p_payload->>'status'='cancelado') then
   update public.orders set status=p_payload->>'status' where id=v_id;
  elsif v_order.status in ('pendiente','parcial') and p_payload->>'status'='recibido' and coalesce((p_payload->>'confirm_difference')::boolean,false) and length(trim(coalesce(p_payload->>'reason','')))>2 then
   update public.orders set status='recibido',note=note||E'\nCierre con diferencia: '||(p_payload->>'reason') where id=v_id;
  else raise exception 'Cambio de estado no permitido'; end if;
 elsif v_kind='usuario' then
  if v_role<>'ADMINISTRADOR' then raise exception 'Solo administrador' using errcode='42501'; end if;
  -- Serialize admin changes and prevent disabling the last active administrator.
  perform pg_advisory_xact_lock(7292026);
  if v_id=auth.uid() then raise exception 'Otro administrador debe modificar tu cuenta'; end if;
  insert into public.profiles(id,display_name,role,active) values(v_id,trim(p_payload->>'display_name'),(p_payload->>'role')::public.app_role,(p_payload->>'active')::boolean)
  on conflict(id) do update set display_name=excluded.display_name,role=excluded.role,active=excluded.active;
 elsif v_kind='configuracion' then
  if v_role<>'ADMINISTRADOR' then raise exception 'Solo administrador' using errcode='42501'; end if;
  update public.settings set max_size_distance=(p_payload->>'max_size_distance')::numeric;
 else raise exception 'Operación desconocida'; end if;
 v_result:=jsonb_build_object('id',v_id);
 update public.operations set result=v_result where id=v_op;
 return v_result;
end $$;
revoke execute on all functions in schema private from public,anon,authenticated;
grant execute on function private.current_role(),private.manager() to authenticated;
revoke execute on function public.execute_operation(uuid,jsonb),public.manage(uuid,jsonb) from public,anon;
grant execute on function public.execute_operation(uuid,jsonb),public.manage(uuid,jsonb) to authenticated;

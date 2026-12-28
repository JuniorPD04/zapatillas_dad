-- Run manually in the Supabase SQL Editor as the project administrator.
-- Replace the example email with the Auth account you just created.
-- This is deliberately not an API function and cannot be used by the browser.
do $$
declare target uuid;
begin
 perform pg_advisory_xact_lock(7292026);
 if exists(select 1 from public.profiles where role='ADMINISTRADOR' and active) then
  raise exception 'Ya existe un administrador activo; usa la gestión de usuarios';
 end if;
 select id into target from auth.users where lower(email)=lower('cambiar@example.com');
 if target is null then raise exception 'Primero crea esa cuenta en Authentication > Users'; end if;
 insert into public.profiles(id,display_name,role,active) values(target,'Administrador','ADMINISTRADOR',true)
 on conflict(id) do update set role='ADMINISTRADOR',active=true;
end $$;

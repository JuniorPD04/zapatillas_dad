import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
export const ids = {
  admin: '00000000-0000-4000-8000-000000000001',
  owner: '00000000-0000-4000-8000-000000000002',
  seller: '00000000-0000-4000-8000-000000000003',
  seller2: '00000000-0000-4000-8000-000000000004',
  disabled: '00000000-0000-4000-8000-000000000005',
}
export const authStub = `
 create role anon nologin;
 create role authenticated nologin;
 create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth to anon,authenticated;
 grant execute on function auth.uid() to anon,authenticated;
`
export async function database() {
  const db = new PGlite()
  await db.exec(authStub)
  await db.exec(
    await readFile(new URL('../migrations/202612270001_core.sql', import.meta.url), 'utf8'),
  )
  await db.exec(await readFile(new URL('../seed.sql', import.meta.url), 'utf8'))
  for (const [name, id] of Object.entries(ids)) {
    await db.query('insert into auth.users values($1)', [id])
    await db.query('insert into public.profiles(id,display_name,role,active) values($1,$2,$3,$4)', [
      id,
      name,
      name === 'admin' ? 'ADMINISTRADOR' : name === 'owner' ? 'PROPIETARIO' : 'VENDEDOR',
      name !== 'disabled',
    ])
  }
  const products = (
    await db.query(
      'select p.*,s.label from public.products p join public.sizes s on s.id=p.size_id order by s.numeric_value',
    )
  ).rows
  const locations = (await db.query('select * from public.locations')).rows
  return {
    db,
    products,
    stand: locations.find((l) => l.name === 'Puesto').id,
    warehouse: locations.find((l) => l.name === 'Almacén').id,
  }
}
export async function as(db, user, fn) {
  await db.exec(`set role ${user ? 'authenticated' : 'anon'}`)
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user ?? ''])
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}
export async function rpc(db, user, payload, key = crypto.randomUUID(), manage = false) {
  return as(db, user, async () => {
    const result = await db.query(
      `select public.${manage ? 'manage' : 'execute_operation'}($1::uuid,$2::jsonb) as result`,
      [key, JSON.stringify(payload)],
    )
    return result.rows[0].result
  })
}
export async function quantity(db, product, location) {
  return Number(
    (
      await db.query(
        'select coalesce((select quantity from public.inventory where product_id=$1 and location_id=$2),0) as q',
        [product, location],
      )
    ).rows[0].q,
  )
}

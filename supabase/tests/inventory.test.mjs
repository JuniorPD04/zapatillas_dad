import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { database, ids, rpc, as, quantity } from './harness.mjs'
let db, products, stand, warehouse
before(async () => {
  ;({ db, products, stand, warehouse } = await database())
})
after(async () => {
  await db?.close()
})
test('todas las tablas públicas tienen RLS y no hay escrituras directas', async () => {
  const result = await db.query(
    "select relname,relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r'",
  )
  assert.ok(result.rows.length >= 17)
  assert.ok(result.rows.every((r) => r.relrowsecurity))
  for (const table of result.rows.map((r) => r.relname)) {
    assert.equal(
      (
        await db.query('select has_table_privilege($1,$2,$3) as allowed', [
          'authenticated',
          `public.${table}`,
          'INSERT,UPDATE,DELETE',
        ])
      ).rows[0].allowed,
      false,
    )
  }
})
test('anónimo no consulta inventario ni invoca RPC', async () => {
  await assert.rejects(
    as(db, null, () => db.query('select * from public.inventory')),
    /permission denied/,
  )
  await assert.rejects(rpc(db, null, { kind: 'venta' }), /permission denied/)
})
test('vendedor no eleva rol ni ajusta mediante llamada directa', async () => {
  await assert.rejects(
    rpc(db, ids.seller, { kind: 'ajuste', quantity: 1 }),
    /Permisos insuficientes/,
  )
  await assert.rejects(
    rpc(
      db,
      ids.seller,
      { kind: 'usuario', id: ids.seller, role: 'ADMINISTRADOR' },
      undefined,
      true,
    ),
    /Permisos insuficientes/,
  )
  await assert.rejects(
    as(db, ids.seller, () =>
      db.query("update public.profiles set role='ADMINISTRADOR' where id=$1", [ids.seller]),
    ),
    /permission denied/,
  )
})
test('apertura auditada, idempotente y sin reapertura', async () => {
  const payload = {
    kind: 'apertura',
    items: [{ product_id: products[0].id, location_id: stand, quantity: 5 }],
  }
  const key = crypto.randomUUID()
  const a = await rpc(db, ids.owner, payload, key)
  const b = await rpc(db, ids.owner, payload, key)
  assert.deepEqual(a, b)
  assert.equal(await quantity(db, products[0].id, stand), 5)
  await assert.rejects(rpc(db, ids.owner, payload), /sin historial/)
  await assert.rejects(rpc(db, ids.owner, { ...payload, items: [] }, key), /otra operación/)
  assert.equal(
    (await db.query("select count(*)::int n from public.stock_movements where kind='apertura'"))
      .rows[0].n,
    1,
  )
})
test('ventas desde puesto y almacén; fracciones, negativos y sobreventa se rechazan', async () => {
  const p = products[0].id
  for (const q of [0, -1, 1.5, null])
    await assert.rejects(
      rpc(db, ids.seller, { kind: 'venta', product_id: p, location_id: stand, quantity: q }),
    )
  const payload = { kind: 'venta', product_id: p, location_id: stand, quantity: 2 }
  const key = crypto.randomUUID()
  await rpc(db, ids.seller, payload, key)
  await rpc(db, ids.seller, payload, key)
  assert.equal(await quantity(db, p, stand), 3)
  await assert.rejects(rpc(db, ids.seller, { ...payload, quantity: 4 }), /Stock insuficiente/)
  assert.equal(await quantity(db, p, stand), 3)
  await rpc(db, ids.owner, { kind: 'ingreso', product_id: p, location_id: warehouse, quantity: 3 })
  await rpc(db, ids.seller, { ...payload, location_id: warehouse, quantity: 1 })
  assert.equal(await quantity(db, p, warehouse), 2)
})
test('traslado atómico, sin crear ventas ni perder stock ante errores', async () => {
  const p = products[0].id
  const before = (await quantity(db, p, stand)) + (await quantity(db, p, warehouse))
  const count = Number((await db.query('select count(*) n from public.sales')).rows[0].n)
  await rpc(db, ids.seller, {
    kind: 'traslado',
    product_id: p,
    location_id: warehouse,
    to_location_id: stand,
    quantity: 2,
  })
  assert.equal((await quantity(db, p, stand)) + (await quantity(db, p, warehouse)), before)
  await assert.rejects(
    rpc(db, ids.seller, {
      kind: 'traslado',
      product_id: p,
      location_id: stand,
      to_location_id: warehouse,
      quantity: 99,
    }),
    /Stock insuficiente/,
  )
  assert.equal((await quantity(db, p, stand)) + (await quantity(db, p, warehouse)), before)
  assert.equal(Number((await db.query('select count(*) n from public.sales')).rows[0].n), count)
})
test('ajuste autorizado requiere motivo; historial inmutable', async () => {
  const p = products[0].id
  await assert.rejects(
    rpc(db, ids.owner, {
      kind: 'ajuste',
      product_id: p,
      location_id: stand,
      quantity: -1,
      reason: '',
    }),
    /justificación/,
  )
  const prior = await quantity(db, p, stand)
  await rpc(db, ids.owner, {
    kind: 'ajuste',
    product_id: p,
    location_id: stand,
    quantity: -1,
    reason: 'Conteo físico',
  })
  assert.equal(await quantity(db, p, stand), prior - 1)
  await assert.rejects(
    as(db, ids.owner, () => db.query('delete from public.stock_movements')),
    /permission denied/,
  )
  await assert.rejects(
    as(db, ids.owner, () => db.query('update public.inventory set quantity=100')),
    /permission denied/,
  )
})
test('reversión devuelve stock una sola vez y excluye la venta confirmada', async () => {
  const p = products[0].id
  const prior = await quantity(db, p, stand)
  const sale = await rpc(db, ids.seller, {
    kind: 'venta',
    product_id: p,
    location_id: stand,
    quantity: 1,
  })
  await assert.rejects(
    rpc(db, ids.seller, { kind: 'reversion', sale_id: sale.id, reason: 'Error de talla' }),
    /Permisos/,
  )
  const key = crypto.randomUUID()
  const payload = { kind: 'reversion', sale_id: sale.id, reason: 'Error de talla' }
  await rpc(db, ids.owner, payload, key)
  await rpc(db, ids.owner, payload, key)
  assert.equal(await quantity(db, p, stand), prior)
  await assert.rejects(rpc(db, ids.owner, payload), /ya revertida/)
  assert.equal(
    (await db.query('select status from public.sales where id=$1', [sale.id])).rows[0].status,
    'revertida',
  )
})
test('revocación inmediata de operaciones y lecturas de cuenta desactivada', async () => {
  await assert.rejects(
    rpc(db, ids.disabled, {
      kind: 'venta',
      product_id: products[0].id,
      location_id: stand,
      quantity: 1,
    }),
    /Acceso denegado/,
  )
  assert.equal(
    (await as(db, ids.disabled, () => db.query('select * from public.inventory'))).rows.length,
    0,
  )
  assert.equal(
    (await as(db, ids.disabled, () => db.query('select * from public.profiles'))).rows.length,
    0,
  )
})
test('RLS vendedor limita historial propio y datos administrativos', async () => {
  assert.equal(
    (await as(db, ids.seller2, () => db.query('select * from public.sales'))).rows.length,
    0,
  )
  assert.equal(
    (await as(db, ids.seller2, () => db.query('select * from public.stock_movements'))).rows.length,
    0,
  )
  assert.equal(
    (await as(db, ids.seller, () => db.query('select * from public.suppliers'))).rows.length,
    0,
  )
  await assert.rejects(
    as(db, ids.seller, () =>
      db.query(
        "select private.delta(gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),1,'ingreso')",
      ),
    ),
    /permission denied/,
  )
})
test('catálogo normaliza nombres e impide SKU duplicados; propietario no asigna roles', async () => {
  await rpc(db, ids.owner, { kind: 'marca', name: '  Nueva    Marca  ' }, undefined, true)
  assert.equal(
    (await db.query("select name from public.brands where name='Nueva Marca'")).rows.length,
    1,
  )
  await assert.rejects(
    rpc(db, ids.owner, { kind: 'marca', name: 'nueva marca' }, undefined, true),
    /duplicate/,
  )
  const { origin, brand_id, color_id, size_id } = products[0]
  await assert.rejects(
    rpc(
      db,
      ids.owner,
      { kind: 'producto', origin, brand_id, color_id, size_id, min_stock: 2 },
      undefined,
      true,
    ),
    /duplicate/,
  )
  await assert.rejects(
    rpc(db, ids.owner, { kind: 'usuario', id: ids.owner, role: 'ADMINISTRADOR' }, undefined, true),
    /Solo administrador/,
  )
})

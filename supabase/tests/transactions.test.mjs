import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { database, rpc, as, ids, quantity } from './harness.mjs'
let db, products, stand, warehouse
before(async () => {
  ;({ db, products, stand, warehouse } = await database())
})
after(async () => {
  await db?.close()
})
test('una apertura con segunda fila inválida revierte el lote completo', async () => {
  await assert.rejects(
    rpc(db, ids.owner, {
      kind: 'apertura',
      items: [
        { product_id: products[0].id, location_id: stand, quantity: 4 },
        { product_id: products[1].id, location_id: stand, quantity: -1 },
      ],
    }),
  )
  assert.equal(await quantity(db, products[0].id, stand), 0)
  assert.equal((await db.query('select count(*)::int n from public.stock_movements')).rows[0].n, 0)
})
test('listas ausentes y vacías no generan operaciones ni pedidos', async () => {
  for (const items of [undefined, null, [], {}]) {
    await assert.rejects(rpc(db, ids.owner, { kind: 'apertura', items }))
    await assert.rejects(rpc(db, ids.owner, { kind: 'pedido', items }, undefined, true))
  }
  assert.equal((await db.query('select count(*)::int n from public.operations')).rows[0].n, 0)
})
test('destino inválido en traslado no descuenta el origen', async () => {
  const p = products[0].id
  await rpc(db, ids.owner, { kind: 'ingreso', product_id: p, location_id: stand, quantity: 3 })
  await assert.rejects(
    rpc(db, ids.seller, {
      kind: 'traslado',
      product_id: p,
      location_id: stand,
      to_location_id: crypto.randomUUID(),
      quantity: 2,
    }),
  )
  assert.equal(await quantity(db, p, stand), 3)
})
test('desactivar desde gestión impide vender usando la misma identidad vigente', async () => {
  await rpc(
    db,
    ids.admin,
    {
      kind: 'usuario',
      id: ids.seller,
      display_name: 'Vendedor desactivado',
      role: 'VENDEDOR',
      active: false,
    },
    undefined,
    true,
  )
  assert.equal(
    (await as(db, ids.seller, () => db.query('select * from public.inventory'))).rows.length,
    0,
  )
  await assert.rejects(
    rpc(db, ids.seller, {
      kind: 'venta',
      product_id: products[0].id,
      location_id: stand,
      quantity: 1,
    }),
    /Acceso denegado/,
  )
  assert.equal(await quantity(db, products[0].id, stand), 3)
  await assert.rejects(
    rpc(db, ids.owner, { kind: 'configuracion', max_size_distance: 5 }, undefined, true),
    /Solo administrador/,
  )
})
test('archivar conserva historial y permite revertir una venta previa', async () => {
  const p = products[0]
  const sale = await rpc(db, ids.seller2, {
    kind: 'venta',
    product_id: p.id,
    location_id: stand,
    quantity: 1,
  })
  const payload = {
    kind: 'producto',
    id: p.id,
    origin: p.origin,
    brand_id: p.brand_id,
    color_id: p.color_id,
    size_id: p.size_id,
    min_stock: 2,
    archived: true,
  }
  await rpc(db, ids.owner, payload, undefined, true)
  await assert.rejects(
    rpc(db, ids.seller2, { kind: 'venta', product_id: p.id, location_id: stand, quantity: 1 }),
    /archivado/,
  )
  await rpc(db, ids.owner, {
    kind: 'reversion',
    sale_id: sale.id,
    reason: 'Corrección luego de archivo',
  })
  assert.equal(await quantity(db, p.id, stand), 3)
})
test('recepción con producto ajeno aborta todas las líneas', async () => {
  const supplier = await rpc(
    db,
    ids.owner,
    { kind: 'proveedor', name: 'Prueba transaccional' },
    undefined,
    true,
  )
  const order = await rpc(
    db,
    ids.owner,
    {
      kind: 'pedido',
      supplier_id: supplier.id,
      status: 'pendiente',
      items: [{ product_id: products[1].id, quantity: 4 }],
    },
    undefined,
    true,
  )
  await assert.rejects(
    rpc(db, ids.owner, {
      kind: 'recepcion',
      order_id: order.id,
      location_id: warehouse,
      items: [
        { product_id: products[1].id, quantity: 2 },
        { product_id: products[2].id, quantity: 1 },
      ],
    }),
    /fuera del pedido/,
  )
  assert.equal(await quantity(db, products[1].id, warehouse), 0)
  assert.equal(
    (await db.query('select received from public.order_items where order_id=$1', [order.id]))
      .rows[0].received,
    0,
  )
})

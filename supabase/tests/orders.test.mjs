import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { database, rpc, ids, quantity } from './harness.mjs'
let db, products, warehouse, supplier, order
before(async () => {
  ;({ db, products, warehouse } = await database())
  supplier = await rpc(
    db,
    ids.owner,
    { kind: 'proveedor', name: 'Proveedor Lima' },
    undefined,
    true,
  )
})
after(async () => {
  await db?.close()
})
test('paquetes conservan distribución por talla', async () => {
  const template = await rpc(
    db,
    ids.owner,
    {
      kind: 'paquete',
      name: 'Docena surtida',
      items: [
        { product_id: products[0].id, quantity: 2 },
        { product_id: products[1].id, quantity: 6 },
        { product_id: products[2].id, quantity: 4 },
      ],
    },
    undefined,
    true,
  )
  const items = (
    await db.query('select * from public.package_template_items where template_id=$1', [
      template.id,
    ])
  ).rows
  assert.equal(
    items.reduce((s, i) => s + i.quantity, 0),
    12,
  )
  order = await rpc(
    db,
    ids.owner,
    {
      kind: 'pedido',
      supplier_id: supplier.id,
      status: 'pendiente',
      items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity * 2 })),
    },
    undefined,
    true,
  )
  assert.equal(await quantity(db, products[0].id, warehouse), 0)
  assert.equal(
    (
      await db.query('select sum(quantity)::int n from public.order_items where order_id=$1', [
        order.id,
      ])
    ).rows[0].n,
    24,
  )
})
test('recepción parcial idempotente actualiza inventario y faltantes', async () => {
  const payload = {
    kind: 'recepcion',
    order_id: order.id,
    location_id: warehouse,
    items: [{ product_id: products[0].id, quantity: 2 }],
  }
  const key = crypto.randomUUID()
  await rpc(db, ids.owner, payload, key)
  await rpc(db, ids.owner, payload, key)
  assert.equal(await quantity(db, products[0].id, warehouse), 2)
  assert.equal(
    (await db.query('select status from public.orders where id=$1', [order.id])).rows[0].status,
    'parcial',
  )
})
test('excedentes requieren confirmación explícita y motivo', async () => {
  const payload = {
    kind: 'recepcion',
    order_id: order.id,
    location_id: warehouse,
    items: [{ product_id: products[0].id, quantity: 3 }],
  }
  await assert.rejects(rpc(db, ids.owner, payload), /Confirma el excedente/)
  await assert.rejects(
    rpc(db, ids.owner, { ...payload, confirm_difference: true }),
    /Confirma el excedente/,
  )
  assert.equal(await quantity(db, products[0].id, warehouse), 2)
  await rpc(db, ids.owner, {
    ...payload,
    confirm_difference: true,
    reason: 'Proveedor envió un par adicional',
  })
  assert.equal(await quantity(db, products[0].id, warehouse), 5)
})
test('recepción total y bloqueo de nuevas recepciones', async () => {
  await rpc(db, ids.owner, {
    kind: 'recepcion',
    order_id: order.id,
    location_id: warehouse,
    items: [
      { product_id: products[1].id, quantity: 12 },
      { product_id: products[2].id, quantity: 8 },
    ],
  })
  assert.equal(
    (await db.query('select status from public.orders where id=$1', [order.id])).rows[0].status,
    'recibido',
  )
  await assert.rejects(
    rpc(db, ids.owner, {
      kind: 'recepcion',
      order_id: order.id,
      location_id: warehouse,
      items: [{ product_id: products[1].id, quantity: 1 }],
    }),
    /no disponible/,
  )
  assert.equal(await quantity(db, products[1].id, warehouse), 12)
})
test('pedido borrador y cancelación no afectan existencias', async () => {
  const o = await rpc(
    db,
    ids.owner,
    {
      kind: 'pedido',
      supplier_id: supplier.id,
      items: [{ product_id: products[1].id, quantity: 12 }],
    },
    undefined,
    true,
  )
  await assert.rejects(
    rpc(db, ids.owner, {
      kind: 'recepcion',
      order_id: o.id,
      location_id: warehouse,
      items: [{ product_id: products[1].id, quantity: 1 }],
    }),
    /no disponible/,
  )
  await rpc(
    db,
    ids.owner,
    { kind: 'estado_pedido', id: o.id, status: 'cancelado' },
    undefined,
    true,
  )
  assert.equal(await quantity(db, products[1].id, warehouse), 12)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import { readFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { authStub, ids } from './harness.mjs'
// Only run against an EMPTY disposable PostgreSQL database, never a business database.
const url = process.env.TEST_DATABASE_URL
test(
  'dos conexiones compiten por el último par; exactamente una venta se confirma',
  { skip: !url },
  async () => {
    if (process.env.ALLOW_DISPOSABLE_DATABASE !== 'yes')
      throw new Error('Confirma un entorno desechable con ALLOW_DISPOSABLE_DATABASE=yes')
    const setup = new pg.Client({ connectionString: url })
    await setup.connect()
    const check = await setup.query(
      "select count(*)::int n from pg_tables where schemaname in ('public','auth')",
    )
    assert.equal(check.rows[0].n, 0, 'Usar una base de datos VACÍA y desechable')
    const clients = []
    try {
      await setup.query(authStub)
      await setup.query(
        await readFile(new URL('../migrations/202612270001_core.sql', import.meta.url), 'utf8'),
      )
      await setup.query(await readFile(new URL('../seed.sql', import.meta.url), 'utf8'))
      for (const [name, id] of Object.entries(ids)) {
        await setup.query('insert into auth.users values($1)', [id])
        await setup.query('insert into public.profiles(id,display_name,role) values($1,$2,$3)', [
          id,
          name,
          name === 'owner' ? 'PROPIETARIO' : 'VENDEDOR',
        ])
      }
      const p = (await setup.query('select id from public.products limit 1')).rows[0].id
      const l = (await setup.query('select id from public.locations limit 1')).rows[0].id
      await setup.query(
        'insert into public.inventory(product_id,location_id,quantity) values($1,$2,1)',
        [p, l],
      )
      for (const user of [ids.seller, ids.seller2]) {
        const c = new pg.Client({ connectionString: url })
        await c.connect()
        clients.push(c)
        await c.query('set role authenticated')
        await c.query("select set_config('request.jwt.claim.sub',$1,false)", [user])
      }
      const payload = JSON.stringify({ kind: 'venta', product_id: p, location_id: l, quantity: 1 })
      // Hold first transaction open while second request enters PostgreSQL.
      await clients[0].query('begin')
      await clients[0].query('select public.execute_operation($1,$2)', [
        crypto.randomUUID(),
        payload,
      ])
      const second = clients[1]
        .query('select public.execute_operation($1,$2)', [crypto.randomUUID(), payload])
        .then(
          () => ({ ok: true }),
          (e) => ({ ok: false, message: e.message }),
        )
      const secondPid = (
        await setup.query(
          "select pid from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and state='active' and query like 'select public.execute_operation%' order by query_start desc limit 1",
        )
      ).rows[0]?.pid
      let blocked = false
      for (let attempt = 0; attempt < 100; attempt++) {
        const waiting = await setup.query(
          "select count(*)::int n from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and wait_event_type='Lock' and query like 'select public.execute_operation%' ",
        )
        if (waiting.rows[0].n > 0) {
          blocked = true
          break
        }
        await delay(20)
      }
      // Commit before assertions so teardown never leaves the second connection blocked.
      await clients[0].query('commit')
      const result = await second
      assert.ok(
        blocked,
        `La segunda conexión debe esperar un bloqueo de PostgreSQL (${secondPid ?? 'pid pendiente'})`,
      )
      assert.equal(result.ok, false)
      assert.match(result.message, /Stock insuficiente/)
      assert.equal(
        (
          await setup.query(
            'select quantity from public.inventory where product_id=$1 and location_id=$2',
            [p, l],
          )
        ).rows[0].quantity,
        0,
      )
      assert.equal((await setup.query('select count(*)::int n from public.sales')).rows[0].n, 1)
    } finally {
      await Promise.all(clients.map((c) => c.end()))
      await setup.end()
    }
  },
)

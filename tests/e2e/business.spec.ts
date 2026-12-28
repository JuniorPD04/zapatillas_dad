import { test as base, expect, type Page, type Route } from '@playwright/test'
// PostgreSQL-backed HTTP adapter used ONLY by this test process.
// @ts-expect-error JavaScript helper runs in Node; not shipped in the browser.
import { database, ids, rpc, as, quantity } from '../../supabase/tests/harness.mjs'
type DB = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
  exec: (sql: string) => Promise<unknown>
  close: () => Promise<void>
}
type Fixture = {
  db: DB
  products: { id: string }[]
  stand: string
  warehouse: string
  dropNextResponse?: boolean
}
const test = base.extend<{ backend: Fixture }>({
  backend: async ({ page }, use) => {
    const backend = (await database()) as Fixture
    const { db, products, stand, warehouse } = backend
    await rpc(db, ids.owner, {
      kind: 'apertura',
      items: [
        { product_id: products[0].id, location_id: stand, quantity: 3 },
        { product_id: products[0].id, location_id: warehouse, quantity: 8 },
        { product_id: products[1].id, location_id: warehouse, quantity: 4 },
      ],
    })
    let currentUser = ids.admin
    let queue = Promise.resolve()
    await page.route('https://almacen-test.supabase.co/**', async (route: Route) => {
      const run = async () => {
        const request = route.request()
        const url = new URL(request.url())
        const body = request.postDataJSON() as Record<string, unknown> | null
        const fulfill = (value: unknown, status = 200) =>
          route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) })
        try {
          if (url.pathname.includes('/auth/v1/token')) {
            if (body?.password === 'incorrecta')
              return fulfill(
                { msg: 'Invalid login credentials', error_code: 'invalid_credentials' },
                400,
              )
            currentUser = body?.email === 'vendedor@example.test' ? ids.seller : ids.admin
            const token = [
              { alg: 'HS256', typ: 'JWT' },
              {
                sub: currentUser,
                role: 'authenticated',
                aud: 'authenticated',
                exp: Math.floor(Date.now() / 1000) + 3600,
              },
              'test-signature',
            ]
              .map((x) =>
                Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url'),
              )
              .join('.')
            return fulfill({
              access_token: token,
              refresh_token: 'test-refresh-token',
              token_type: 'bearer',
              expires_in: 3600,
              user: {
                id: currentUser,
                aud: 'authenticated',
                role: 'authenticated',
                email: body?.email,
                app_metadata: { provider: 'email' },
                user_metadata: {},
                created_at: new Date().toISOString(),
              },
            })
          }
          if (url.pathname.includes('/auth/v1/logout')) return fulfill({})
          if (url.pathname.includes('/auth/v1/user'))
            return fulfill({ id: currentUser, email: 'admin@example.test' })
          const table = url.pathname.split('/').at(-1)!
          if (url.pathname.includes('/rpc/')) {
            if (!['manage', 'execute_operation'].includes(table)) return fulfill({}, 404)
            const result = await rpc(
              db,
              currentUser,
              body?.p_payload,
              body?.p_key,
              table === 'manage',
            )
            if (backend.dropNextResponse) {
              backend.dropNextResponse = false
              await route.abort('failed')
              return
            }
            return fulfill(result)
          }
          const tables = [
            'profiles',
            'brands',
            'colors',
            'sizes',
            'settings',
            'products',
            'locations',
            'inventory',
            'sales',
            'sale_items',
            'stock_movements',
            'suppliers',
            'orders',
            'order_items',
            'package_templates',
            'package_template_items',
          ]
          if (!tables.includes(table)) return fulfill({}, 404)
          const result = await as(db, currentUser, () => db.query(`select * from public.${table}`))
          let rows = result.rows
          const id = url.searchParams.get('id')
          if (id?.startsWith('eq.'))
            rows = rows.filter((r: Record<string, unknown>) => r.id === id.slice(3))
          const offset = Number(url.searchParams.get('offset') ?? 0)
          const limit = Number(url.searchParams.get('limit') ?? 1000)
          return fulfill(rows.slice(offset, offset + limit))
        } catch (error) {
          return fulfill(
            { message: error instanceof Error ? error.message : 'Error SQL', code: 'P0001' },
            400,
          )
        }
      }
      const pending = queue.then(run)
      queue = pending.then(() => {})
      await pending
    })
    try {
      await use(backend)
    } finally {
      await page.unrouteAll({ behavior: 'ignoreErrors' })
      await queue.catch(() => {})
      await db.close()
    }
  },
})
async function login(page: Page, email = 'admin@example.test') {
  await page.goto('/')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña').fill('clave-de-prueba')
  await page.getByRole('button', { name: 'Ingresar al negocio' }).click()
  await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible()
}
test('inicio de sesión, búsqueda, venta desde puesto y almacén, traslado y reversión', async ({
  page,
  backend,
}) => {
  await login(page)
  await page.getByRole('textbox', { name: 'Buscar desde inicio' }).fill('Cacy')
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Buscar zapatillas', exact: true })).toHaveValue(
    'Cacy',
  )
  const row = page
    .locator('.product-row')
    .filter({ has: page.locator('.size-tile', { hasText: '38' }) })
  await row.getByRole('button', { name: 'Vender', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Registrar venta', exact: true })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await quantity(backend.db, backend.products[0].id, backend.stand)).toBe(2)
  await row.getByRole('button', { name: 'Vender', exact: true }).click()
  await page.getByLabel('Vender desde').selectOption(backend.warehouse)
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Registrar venta', exact: true })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await quantity(backend.db, backend.products[0].id, backend.warehouse)).toBe(7)
  await row.getByRole('button', { name: /Trasladar/ }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Trasladar pares', exact: true })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await quantity(backend.db, backend.products[0].id, backend.stand)).toBe(3)
  await page.goto('/historial')
  await page.getByRole('button', { name: 'Revertir', exact: true }).first().click()
  await page.getByLabel('Motivo de la corrección').fill('Cliente cambió de talla')
  await page.getByRole('button', { name: 'Confirmar reversión' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText(/· revertida/)).toBeVisible()
})
test('ajuste con motivo, alertas y estadísticas en escritorio y teléfono', async ({
  page,
  backend,
}) => {
  await login(page)
  await page.goto('/inventario')
  const row = page
    .locator('.product-row')
    .filter({ has: page.locator('.size-tile', { hasText: '38' }) })
  await row.getByRole('button', { name: 'Ajuste', exact: true }).click()
  await page.getByLabel('Diferencia en pares').fill('-1')
  await page.getByLabel('Justificación', { exact: true }).fill('Par dañado en conteo')
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Ajustar existencias', exact: true })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await quantity(backend.db, backend.products[0].id, backend.stand)).toBe(2)
  await page.goto('/alertas')
  await expect(page.getByRole('heading', { name: 'Alertas', exact: true })).toBeVisible()
  await expect(page.getByText('Trasladar al puesto', { exact: true })).toBeVisible()
  await page.goto('/estadisticas')
  await expect(page.getByRole('heading', { name: 'Estadísticas', exact: true })).toBeVisible()
  await expect(page.getByText('No hay ventas confirmadas para este periodo.')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible()
  await page.screenshot({
    path: `test-results/inicio-${test.info().project.name}.png`,
    fullPage: true,
  })
})
test('pedido por docenas, resumen y recepción parcial y total', async ({ page, backend }) => {
  await login(page)
  await page.goto('/pedidos')
  await page.getByRole('button', { name: 'Agregar', exact: true }).click()
  await page.getByLabel('Nombre', { exact: true }).fill('Proveedor de Lima')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Nuevo pedido' }).click()
  await page.getByLabel('Proveedor', { exact: true }).selectOption({ label: 'Proveedor de Lima' })
  await page.getByLabel('Producto', { exact: true }).selectOption(backend.products[0].id)
  await page.getByLabel('Unidad', { exact: true }).selectOption('12')
  await page.getByRole('button', { name: 'Agregar línea' }).click()
  await page.getByRole('button', { name: 'Guardar pedido' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('0 / 12')).toBeVisible()
  await page.getByRole('button', { name: 'Recibir mercadería', exact: true }).click()
  await page.getByLabel(/Faltan 12/).fill('5')
  await page.getByRole('button', { name: 'Confirmar recepción' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Parcialmente recibido', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Recibir mercadería', exact: true }).click()
  await page.getByLabel(/Faltan 7/).fill('7')
  await page.getByRole('button', { name: 'Confirmar recepción' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Recibido', { exact: true })).toBeVisible()
  expect(await quantity(backend.db, backend.products[0].id, backend.warehouse)).toBe(20)
})
test('vendedor tiene rutas restringidas; desconexión bloquea la operación', async ({
  page,
  context,
  backend,
}) => {
  await login(page, 'vendedor@example.test')
  await page.goto('/pedidos')
  await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible()
  await page.goto('/inventario')
  await expect(page.getByRole('button', { name: 'Carga inicial' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Ajuste', exact: true })).toHaveCount(0)
  await context.setOffline(true)
  await expect(page.getByRole('heading', { name: 'Sin conexión' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Vender', exact: true })).toHaveCount(0)
  expect(await quantity(backend.db, backend.products[0].id, backend.stand)).toBe(3)
  await context.setOffline(false)
  await expect(page.getByRole('heading', { name: 'Inventario', exact: true })).toBeVisible()
})
test('apertura CSV validada, exportación y búsqueda de tallas cercanas', async ({
  page,
  backend,
}) => {
  await login(page)
  await page.goto('/inventario')
  await page.getByRole('button', { name: 'Carga inicial', exact: true }).click()
  const csv = `product_id,location_id,quantity\n${backend.products[2].id},${backend.stand},2`
  await page
    .getByLabel('Archivo CSV')
    .setInputFiles({ name: 'apertura.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await expect(page.getByRole('heading', { name: 'Vista previa · 1 filas' })).toBeVisible()
  await page.getByRole('button', { name: 'Confirmar apertura de 2 pares' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await quantity(backend.db, backend.products[2].id, backend.stand)).toBe(2)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  expect((await download).suggestedFilename()).toBe('inventario.csv')
  await page.goto('/buscar')
  await page.getByLabel('Talla', { exact: true }).selectOption({ label: '38 · EU' })
  await page.getByLabel('Marca', { exact: true }).selectOption({ label: 'Cacy' })
  await expect(page.locator('.product-row').first().locator('.size-tile')).toContainText('38')
  await expect(page.getByText('Nacional · Talla cercana (±1)', { exact: true })).toBeVisible()
})
test('respuesta perdida reutiliza la clave después de recargar y no duplica la venta', async ({
  page,
  backend,
}) => {
  await login(page)
  await page.goto('/buscar')
  const row = page
    .locator('.product-row')
    .filter({ has: page.locator('.size-tile', { hasText: '38' }) })
  backend.dropNextResponse = true
  await row.getByRole('button', { name: 'Vender', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Registrar venta', exact: true })
    .click()
  await expect(page.getByRole('status')).toContainText('No se pudo confirmar')
  expect(await quantity(backend.db, backend.products[0].id, backend.stand)).toBe(2)
  await page.reload()
  await row.getByRole('button', { name: 'Vender', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Registrar venta', exact: true })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await quantity(backend.db, backend.products[0].id, backend.stand)).toBe(2)
  expect((await backend.db.query('select count(*)::int n from public.sales')).rows[0].n).toBe(1)
})

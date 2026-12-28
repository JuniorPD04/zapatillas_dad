import { expect, test } from '@playwright/test'
test.use({ serviceWorkers: 'allow' })
test('PWA precachea solo estáticos y muestra desconexión tras recargar', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Continuemos el día.' })).toBeVisible()
  const manifest = await page.request.get('/manifest.webmanifest')
  expect((await manifest.json()).display).toBe('standalone')
  const cached = await page.evaluate(async () => {
    const values = []
    for (const key of await caches.keys())
      for (const request of await (await caches.open(key)).keys()) values.push(request.url)
    return values
  })
  expect(cached.length).toBeGreaterThan(3)
  expect(cached.every((url) => !url.includes('supabase'))).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sin conexión' })).toBeVisible()
  await context.setOffline(false)
})

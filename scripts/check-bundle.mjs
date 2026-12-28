import { readdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`
    if (entry.isDirectory()) {
      await scan(path)
      continue
    }
    if (!/\.(js|html|json)$/.test(path)) continue
    const text = await readFile(path, 'utf8')
    assert.ok(
      !/sb_secret_[A-Za-z0-9_-]+|postgres(?:ql)?:\/\/|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_DB_PASSWORD/.test(
        text,
      ),
      `Posible secreto en ${path}`,
    )
    for (const jwt of text.matchAll(/eyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g)) {
      try {
        assert.notEqual(
          JSON.parse(Buffer.from(jwt[1], 'base64url').toString()).role,
          'service_role',
          `Clave privilegiada en ${path}`,
        )
      } catch (error) {
        if (error.code === 'ERR_ASSERTION') throw error
      }
    }
  }
}
await scan('dist')
process.stdout.write(
  'Bundle revisado: no se detectaron claves privilegiadas ni cadenas de conexión.\n',
)

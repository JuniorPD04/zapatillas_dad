import { PGlite } from '@electric-sql/pglite'
import { readFile, writeFile } from 'node:fs/promises'
import { authStub } from '../supabase/tests/harness.mjs'
const db = new PGlite()
try {
  await db.exec(authStub)
  await db.exec(await readFile('supabase/migrations/202612270001_core.sql', 'utf8'))
  const columns = (
    await db.query(
      "select table_name,column_name,udt_name,is_nullable,column_default from information_schema.columns where table_schema='public' order by table_name,ordinal_position",
    )
  ).rows
  const enumRows = (
    await db.query(
      'select t.typname,e.enumlabel from pg_type t join pg_enum e on e.enumtypid=t.oid order by e.enumsortorder',
    )
  ).rows
  const enums = new Map()
  enumRows.forEach((r) =>
    enums.set(r.typname, [...(enums.get(r.typname) ?? []), JSON.stringify(r.enumlabel)]),
  )
  const tables = new Map()
  columns.forEach((r) => tables.set(r.table_name, [...(tables.get(r.table_name) ?? []), r]))
  const typeOf = (c) => {
    const type = enums.has(c.udt_name)
      ? enums.get(c.udt_name).join(' | ')
      : ['int2', 'int4', 'int8', 'numeric', 'float4', 'float8'].includes(c.udt_name)
        ? 'number'
        : c.udt_name === 'bool'
          ? 'boolean'
          : ['json', 'jsonb'].includes(c.udt_name)
            ? 'Json'
            : 'string'
    return type + (c.is_nullable === 'YES' ? ' | null' : '')
  }
  let output =
    '// Generated from the SQL migration using PostgreSQL. Run npm run db:types.\nexport type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]\nexport type Database = { public: { Tables: {\n'
  for (const [table, cs] of tables) {
    output += `${table}: { Row: {\n${cs.map((c) => `${c.column_name}: ${typeOf(c)}`).join('\n')}\n}; Insert: {\n${cs.map((c) => `${c.column_name}${c.column_default !== null || c.is_nullable === 'YES' ? '?' : ''}: ${typeOf(c)}`).join('\n')}\n}; Update: {\n${cs.map((c) => `${c.column_name}?: ${typeOf(c)}`).join('\n')}\n}; Relationships: [] };\n`
  }
  output +=
    '}; Views: Record<string, never>; Functions: { execute_operation: { Args: { p_key: string; p_payload: Json }; Returns: Json }; manage: { Args: { p_key: string; p_payload: Json }; Returns: Json } }; Enums: { app_role: ' +
    enums.get('app_role').join(' | ') +
    ' }; CompositeTypes: Record<string, never> } }\n'
  await writeFile('src/types/database.generated.ts', output)
} finally {
  await db.close()
}

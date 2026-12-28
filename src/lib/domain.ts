import Papa from 'papaparse'
import { z } from 'zod'
import type { Product, Snapshot } from '../types/domain'
export const positiveInteger = z.coerce
  .number()
  .int('Usa pares enteros.')
  .positive('Ingresa al menos un par.')
  .max(100000)
export function nameOf(data: Snapshot, p: Product) {
  return `${data.brands.find((b) => b.id === p.brand_id)?.name ?? 'Marca'} · ${data.colors.find((c) => c.id === p.color_id)?.name ?? 'Color'} · ${data.sizes.find((s) => s.id === p.size_id)?.label ?? ''}`
}
export function stock(data: Snapshot, productId: string, locationId?: string) {
  return data.inventory
    .filter((i) => i.product_id === productId && (!locationId || i.location_id === locationId))
    .reduce((s, i) => s + i.quantity, 0)
}
export interface Filters {
  text: string
  brand: string
  color: string
  origin: string
  size: string
  location: string
  available: boolean
  archived?: boolean
}
export function search(data: Snapshot, f: Filters) {
  const target = data.sizes.find((s) => s.id === f.size)
  const distance = data.settings[0]?.max_size_distance ?? 2
  return data.products
    .filter((p) => p.archived === Boolean(f.archived))
    .flatMap((p) => {
      if (f.origin && p.origin !== f.origin) return []
      const haystack =
        `${nameOf(data, p)} ${p.origin} ${data.sizes.find((s) => s.id === p.size_id)?.system}`.toLocaleLowerCase(
          'es',
        )
      if (
        !f.text
          .trim()
          .toLocaleLowerCase('es')
          .split(/\s+/)
          .every((term) => haystack.includes(term))
      )
        return []
      const available = stock(data, p.id, f.location) > 0
      if (f.available && !available) return []
      const same = (!f.brand || p.brand_id === f.brand) && (!f.color || p.color_id === f.color)
      const size = data.sizes.find((s) => s.id === p.size_id)
      if (!target) return same ? [{ product: p, rank: available ? 0 : 10, distance: 0 }] : []
      if (p.size_id === f.size)
        return [{ product: p, rank: same ? (available ? 0 : 10) : available ? 5 : 11, distance: 0 }]
      if (
        same &&
        available &&
        target.numeric_value !== null &&
        size?.numeric_value != null &&
        size.system === target.system
      ) {
        const delta = Math.abs(size.numeric_value - target.numeric_value)
        if (delta > 0 && delta <= distance)
          return [{ product: p, rank: 1 + delta / 10, distance: delta }]
      }
      return []
    })
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        nameOf(data, a.product).localeCompare(nameOf(data, b.product), 'es', { numeric: true }),
    )
}
export function csvCell(value: unknown) {
  const s = String(value ?? '')
  return /^[\s]*[=+\-@\t\r]/.test(s) ? `'${s}` : s
}
export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  const content = Papa.unparse(
    rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, csvCell(v)]))),
  )
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const openingRow = z.object({
  product_id: z.string().uuid(),
  location_id: z.string().uuid(),
  quantity: positiveInteger,
})
export function parseOpening(text: string, data: Snapshot) {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  })
  if (parsed.errors.length) throw new Error('CSV inválido: revisa separadores y comillas.')
  if (parsed.data.length === 0 || parsed.data.length > 1000)
    throw new Error('Carga entre 1 y 1000 filas.')
  const seen = new Set<string>()
  return parsed.data.map((row, index) => {
    const result = openingRow.safeParse(row)
    if (!result.success)
      throw new Error(`Fila ${index + 2}: verifica UUID y cantidad entera positiva.`)
    const r = result.data
    const key = r.product_id + r.location_id
    if (seen.has(key)) throw new Error(`Fila ${index + 2}: producto y ubicación repetidos.`)
    seen.add(key)
    if (
      !data.products.some((p) => p.id === r.product_id && !p.archived) ||
      !data.locations.some((l) => l.id === r.location_id)
    )
      throw new Error(`Fila ${index + 2}: producto o ubicación inexistente.`)
    return r
  })
}
export function limaDate(value: string) {
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}
export function businessDay(value: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))
}

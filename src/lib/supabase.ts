import { createClient } from '@supabase/supabase-js'
import type { Payload, Snapshot, Tables } from '../types/domain'
import type { Database, Json } from '../types/database.generated'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const configured = Boolean(
  url && key && !key.includes('REEMPLAZAR') && !url.includes('tu-proyecto'),
)
export const supabase = configured
  ? createClient<Database>(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null
export function client() {
  if (!supabase) throw new Error('Configura la conexión a Supabase.')
  return supabase
}
async function read<K extends keyof Tables>(table: K): Promise<Tables[K][]> {
  const rows: Tables[K][] = []
  // All pages use stable primary-key ordering; never silently truncate at PostgREST's limit.
  for (let from = 0; ; from += 1000) {
    const order =
      table === 'inventory'
        ? 'product_id'
        : table === 'package_template_items'
          ? 'template_id'
          : 'id'
    let request = client().from(table).select('*').order(order)
    if (table === 'inventory') request = request.order('location_id')
    if (table === 'package_template_items') request = request.order('product_id')
    const { data, error } = await request.range(from, from + 999)
    if (error) throw error
    rows.push(...(data as unknown as Tables[K][]))
    if (data.length < 1000) break
  }
  return rows
}
export async function fetchSnapshot(manager: boolean): Promise<Snapshot> {
  const names = [
    'profiles',
    'brands',
    'colors',
    'sizes',
    'products',
    'locations',
    'inventory',
    'sales',
    'sale_items',
    'stock_movements',
    'settings',
    ...(manager
      ? ['suppliers', 'orders', 'order_items', 'package_templates', 'package_template_items']
      : []),
  ] as (keyof Tables)[]
  const entries = await Promise.all(names.map(async (name) => [name, await read(name)] as const))
  const snapshot: Snapshot = {
    profiles: [],
    brands: [],
    colors: [],
    sizes: [],
    products: [],
    locations: [],
    inventory: [],
    sales: [],
    sale_items: [],
    stock_movements: [],
    settings: [],
    suppliers: [],
    orders: [],
    order_items: [],
    package_templates: [],
    package_template_items: [],
  }
  return Object.assign(snapshot, Object.fromEntries(entries))
}
export async function execute(payload: Payload, key: string, administrative = false) {
  const { data, error } = await client().rpc(administrative ? 'manage' : 'execute_operation', {
    p_key: key,
    p_payload: payload as Json,
  })
  if (error) throw error
  return data as { id: string }
}
export function friendlyError(error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String(error.message)
        : ''
  const safe = [
    'Revisa los campos del formulario.',
    'Stock insuficiente',
    'Cantidad inválida',
    'Indica una justificación',
    'Permisos insuficientes',
    'Acceso denegado',
    'Venta inexistente o ya revertida',
    'Confirma el excedente e indica el motivo',
    'La apertura requiere un producto y ubicación sin historial',
    'Producto archivado o inexistente',
    'Cambio de estado no permitido',
    'Otro administrador debe modificar tu cuenta',
    'La clave ya pertenece a otra operación',
  ]
  if (safe.includes(message)) return message
  if (message.includes('duplicate key')) return 'Esta combinación ya está registrada.'
  if (message.includes('Invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (message.includes('Email not confirmed')) return 'El correo todavía no está confirmado.'
  return 'No se pudo confirmar la solicitud. Revisa tu conexión y vuelve a intentarlo con los mismos datos.'
}

import { z } from 'zod'
import { positiveInteger } from './domain'
const uuid = z.string().uuid()
const name = z.string().trim().min(1).max(150)
const reason = z.string().trim().min(3, 'Indica una justificación.').max(2000)
const line = z.object({ product_id: uuid, quantity: positiveInteger })
const stockFields = { product_id: uuid, location_id: uuid, quantity: positiveInteger }
export const payloadSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('venta'), ...stockFields }),
  z.object({ kind: z.literal('ingreso'), ...stockFields }),
  z.object({ kind: z.literal('traslado'), ...stockFields, to_location_id: uuid }),
  z.object({
    kind: z.literal('ajuste'),
    product_id: uuid,
    location_id: uuid,
    quantity: z
      .number()
      .int()
      .min(-100000)
      .max(100000)
      .refine((q) => q !== 0),
    reason,
  }),
  z.object({
    kind: z.literal('apertura'),
    items: z
      .array(line.extend({ location_id: uuid }))
      .min(1)
      .max(1000),
  }),
  z.object({ kind: z.literal('reversion'), sale_id: uuid, reason }),
  z.object({
    kind: z.literal('recepcion'),
    order_id: uuid,
    location_id: uuid,
    items: z.array(line).min(1).max(500),
    confirm_difference: z.boolean(),
    reason: z.string().max(2000),
  }),
  z.object({ kind: z.literal('marca'), id: uuid.optional(), name }),
  z.object({ kind: z.literal('color'), id: uuid.optional(), name }),
  z.object({
    kind: z.literal('talla'),
    id: uuid.optional(),
    system: z.string().trim().min(1).max(40),
    label: z.string().trim().min(1).max(30),
    numeric_value: z.union([z.string(), z.number(), z.null()]).optional(),
  }),
  z.object({
    kind: z.literal('producto'),
    id: uuid.optional(),
    origin: z.enum(['nacional', 'importada']),
    brand_id: uuid,
    color_id: uuid,
    size_id: uuid,
    min_stock: z.number().int().nonnegative(),
    archived: z.boolean(),
  }),
  z.object({
    kind: z.literal('proveedor'),
    id: uuid.optional(),
    name,
    contact: z.string().max(500),
    archived: z.boolean(),
  }),
  z.object({ kind: z.literal('paquete'), name, items: z.array(line).min(1).max(100) }),
  z.object({
    kind: z.literal('pedido'),
    supplier_id: uuid,
    note: z.string().max(2000),
    status: z.enum(['borrador', 'pendiente']),
    items: z.array(line).min(1).max(500),
  }),
  z.object({
    kind: z.literal('estado_pedido'),
    id: uuid,
    status: z.enum(['pendiente', 'cancelado', 'recibido']),
    reason: z.string().optional(),
    confirm_difference: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('usuario'),
    id: uuid,
    display_name: name,
    role: z.enum(['VENDEDOR', 'PROPIETARIO', 'ADMINISTRADOR']),
    active: z.boolean(),
  }),
  z.object({ kind: z.literal('configuracion'), max_size_distance: z.number().min(0).max(5) }),
])

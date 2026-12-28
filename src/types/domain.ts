export type Role = 'ADMINISTRADOR' | 'PROPIETARIO' | 'VENDEDOR'
export interface Profile {
  id: string
  display_name: string
  role: Role
  active: boolean
}
export interface Named {
  id: string
  name: string
}
export interface Size {
  id: string
  system: string
  label: string
  numeric_value: number | null
}
export interface Product {
  id: string
  origin: 'nacional' | 'importada'
  brand_id: string
  color_id: string
  size_id: string
  min_stock: number
  archived: boolean
}
export interface Inventory {
  product_id: string
  location_id: string
  quantity: number
}
export interface Sale {
  id: string
  seller_id: string
  status: 'confirmada' | 'revertida'
  created_at: string
}
export interface SaleItem {
  id: string
  sale_id: string
  product_id: string
  location_id: string
  quantity: number
}
export interface Movement {
  id: string
  product_id: string
  location_id: string
  delta: number
  kind: string
  actor_id: string
  created_at: string
  reason: string
  sale_item_id: string | null
  order_item_id: string | null
}
export interface Supplier extends Named {
  contact: string
  archived: boolean
}
export interface Order {
  id: string
  supplier_id: string
  status: 'borrador' | 'pendiente' | 'parcial' | 'recibido' | 'cancelado'
  created_at: string
  note: string
}
export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  received: number
}
export interface PackageItem {
  template_id: string
  product_id: string
  quantity: number
}
export interface Tables {
  profiles: Profile
  brands: Named
  colors: Named
  sizes: Size
  products: Product
  locations: Named
  inventory: Inventory
  sales: Sale
  sale_items: SaleItem
  stock_movements: Movement
  suppliers: Supplier
  orders: Order
  order_items: OrderItem
  package_templates: Named
  package_template_items: PackageItem
  settings: { id: boolean; max_size_distance: number }
}
export type Snapshot = { [K in keyof Tables]: Tables[K][] }
export type Payload = Record<string, unknown>

import { describe, expect, it } from 'vitest'
import { businessDay, csvCell, parseOpening, positiveInteger, search } from './domain'
import type { Snapshot } from '../types/domain'
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const data: Snapshot = {
  profiles: [],
  brands: [
    { id: uuid(1), name: 'Cacy' },
    { id: uuid(2), name: 'Bata' },
  ],
  colors: [{ id: uuid(3), name: 'Negro' }],
  sizes: [
    { id: uuid(4), system: 'EU', label: '39', numeric_value: 39 },
    { id: uuid(5), system: 'EU', label: '40', numeric_value: 40 },
    { id: uuid(6), system: 'US', label: '40', numeric_value: 40 },
  ],
  products: [
    {
      id: uuid(7),
      brand_id: uuid(1),
      color_id: uuid(3),
      size_id: uuid(4),
      origin: 'nacional',
      min_stock: 2,
      archived: false,
    },
    {
      id: uuid(8),
      brand_id: uuid(1),
      color_id: uuid(3),
      size_id: uuid(5),
      origin: 'nacional',
      min_stock: 2,
      archived: false,
    },
    {
      id: uuid(9),
      brand_id: uuid(2),
      color_id: uuid(3),
      size_id: uuid(4),
      origin: 'importada',
      min_stock: 2,
      archived: false,
    },
    {
      id: uuid(10),
      brand_id: uuid(1),
      color_id: uuid(3),
      size_id: uuid(6),
      origin: 'nacional',
      min_stock: 2,
      archived: false,
    },
  ],
  locations: [{ id: uuid(11), name: 'Puesto' }],
  inventory: [7, 8, 9, 10].map((n) => ({
    product_id: uuid(n),
    location_id: uuid(11),
    quantity: 1,
  })),
  sales: [],
  sale_items: [],
  stock_movements: [],
  suppliers: [],
  orders: [],
  order_items: [],
  package_templates: [],
  package_template_items: [],
  settings: [{ id: true, max_size_distance: 2 }],
}
const filters = {
  text: '',
  brand: uuid(1),
  color: uuid(3),
  origin: '',
  size: uuid(4),
  location: '',
  available: true,
}
describe('búsqueda determinista', () => {
  it('ordena exacta, cercana y alternativas en talla; no compara sistemas diferentes', () => {
    expect(search(data, filters).map((r) => r.product.id)).toEqual([uuid(7), uuid(8), uuid(9)])
  })
  it('respeta distancia configurable y disponibilidad', () => {
    expect(
      search({ ...data, settings: [{ id: true, max_size_distance: 0 }] }, filters).map(
        (r) => r.product.id,
      ),
    ).toEqual([uuid(7), uuid(9)])
  })
  it('filtra por atributos y ubicación', () => {
    expect(search(data, { ...filters, size: '', text: 'cacy', location: uuid(11) })).toHaveLength(3)
    expect(search(data, { ...filters, location: uuid(999) })).toHaveLength(0)
  })
})
describe('CSV y cantidades', () => {
  it('rechaza cantidades negativas, fraccionarias y cero', () => {
    for (const q of [-1, 0, 1.5, 'abc']) expect(positiveInteger.safeParse(q).success).toBe(false)
  })
  it('neutraliza fórmulas aun con espacios iniciales', () => {
    for (const s of ['=1+1', ' +cmd', '-1', '@SUM(A1)', '\t=1']) expect(csvCell(s)).toBe(`'${s}`)
    expect(csvCell('Cacy')).toBe('Cacy')
  })
  it('valida CSV, referencias y duplicados', () => {
    const text = `product_id,location_id,quantity\n${uuid(7)},${uuid(11)},2`
    expect(parseOpening(text, data)[0].quantity).toBe(2)
    expect(() => parseOpening(text + `\n${uuid(7)},${uuid(11)},1`, data)).toThrow('repetidos')
    expect(() => parseOpening(text.replace(',2', ',1.5'), data)).toThrow('entera')
  })
  it('calcula el día de negocio en Perú', () => {
    expect(businessDay('2026-12-28T02:00:00Z')).toBe('2026-12-27')
  })
})

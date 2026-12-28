import { useState } from 'react'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useBusiness } from '../../app/business'
import { businessDay, downloadCsv, nameOf, stock } from '../../lib/domain'
import { Field } from '../../components/ui'
export default function AnalyticsPage() {
  const data = useBusiness()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [group, setGroup] = useState('diaria')
  const [dimension, setDimension] = useState('marca')
  const [seller, setSeller] = useState('')
  const [origin, setOrigin] = useState('')
  const [brand, setBrand] = useState('')
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const matches = (id: string) => {
    const p = data.products.find((p) => p.id === id)
    return Boolean(
      p &&
      (!origin || p.origin === origin) &&
      (!brand || p.brand_id === brand) &&
      (!color || p.color_id === color) &&
      (!size || p.size_id === size),
    )
  }
  const sales = data.sales.filter(
    (s) =>
      s.status === 'confirmada' &&
      (!from || businessDay(s.created_at) >= from) &&
      (!to || businessDay(s.created_at) <= to) &&
      (!seller || s.seller_id === seller),
  )
  const ids = new Map(sales.map((s) => [s.id, s]))
  const items = data.sale_items.filter((i) => ids.has(i.sale_id) && matches(i.product_id))
  const periods = new Map<string, number>()
  const dimensions = new Map<string, number>()
  const rotation = new Map<string, number>()
  items.forEach((i) => {
    const sale = ids.get(i.sale_id)!
    const day = businessDay(sale.created_at)
    let period = day
    if (group === 'mensual') period = day.slice(0, 7)
    if (group === 'semanal') {
      const d = new Date(day + 'T12:00:00Z')
      d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
      period = d.toISOString().slice(0, 10)
    }
    periods.set(period, (periods.get(period) ?? 0) + i.quantity)
    rotation.set(i.product_id, (rotation.get(i.product_id) ?? 0) + i.quantity)
    const p = data.products.find((p) => p.id === i.product_id)!
    const label =
      dimension === 'marca'
        ? data.brands.find((b) => b.id === p.brand_id)?.name
        : dimension === 'color'
          ? data.colors.find((c) => c.id === p.color_id)?.name
          : dimension === 'talla'
            ? `${data.sizes.find((s) => s.id === p.size_id)?.label} ${data.sizes.find((s) => s.id === p.size_id)?.system}`
            : dimension === 'procedencia'
              ? p.origin
              : data.profiles.find((p) => p.id === sale.seller_id)?.display_name
    dimensions.set(label ?? 'Sin nombre', (dimensions.get(label ?? 'Sin nombre') ?? 0) + i.quantity)
  })
  const chart = [...periods]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([periodo, pares]) => ({ periodo, pares }))
  const ranking = data.products
    .filter((p) => !p.archived && matches(p.id))
    .map((p) => ({
      producto: nameOf(data, p),
      vendidos: rotation.get(p.id) ?? 0,
      stock: stock(data, p.id),
    }))
    .sort((a, b) => b.vendidos - a.vendidos)
  const pending = data.order_items
    .filter((i) =>
      data.orders.some((o) => o.id === i.order_id && ['pendiente', 'parcial'].includes(o.status)),
    )
    .reduce((s, i) => s + Math.max(0, i.quantity - i.received), 0)
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">DECIDE CON TUS DATOS</p>
          <h1>Estadísticas</h1>
          <p>Ventas confirmadas, en hora de Perú. Las reversiones se excluyen.</p>
        </div>
        <button onClick={() => downloadCsv('rotacion.csv', ranking)}>Exportar rotación</button>
      </div>
      <section className="filters">
        <Field label="Marca">
          <select value={brand} onChange={(e) => setBrand(e.target.value)}>
            <option value="">Todas</option>
            {data.brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Color">
          <select value={color} onChange={(e) => setColor(e.target.value)}>
            <option value="">Todos</option>
            {data.colors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Talla">
          <select value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="">Todas</option>
            {data.sizes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} · {s.system}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Desde">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="Hasta">
          <input type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <Field label="Evolución">
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="diaria">Diaria</option>
            <option value="semanal">Semanal (lunes)</option>
            <option value="mensual">Mensual</option>
          </select>
        </Field>
        <Field label="Vendedor">
          <select value={seller} onChange={(e) => setSeller(e.target.value)}>
            <option value="">Todos</option>
            {data.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Procedencia">
          <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
            <option value="">Todas</option>
            <option value="nacional">Nacional</option>
            <option value="importada">Importada</option>
          </select>
        </Field>
      </section>
      <div className="summary-strip">
        <div>
          <strong>{items.reduce((s, i) => s + i.quantity, 0)}</strong>
          <span>pares vendidos</span>
        </div>
        {data.locations.map((l) => (
          <div key={l.id}>
            <strong>
              {data.inventory
                .filter((i) => i.location_id === l.id)
                .reduce((s, i) => s + i.quantity, 0)}
            </strong>
            <span>pares en {l.name.toLowerCase()}</span>
          </div>
        ))}
        <div>
          <strong>{pending}</strong>
          <span>pares por recibir</span>
        </div>
      </div>
      <p className="small muted">
        Stock actual: {data.products.filter((p) => !p.archived && stock(data, p.id) === 0).length}{' '}
        productos agotados ·{' '}
        {
          data.products.filter(
            (p) => !p.archived && stock(data, p.id) > 0 && stock(data, p.id) <= p.min_stock,
          ).length
        }{' '}
        con stock bajo.
      </p>
      <section className="panel">
        <h2>Evolución de pares vendidos</h2>
        {chart.length ? (
          <div className="chart" role="img" aria-label="Gráfico de pares vendidos por periodo">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid vertical={false} stroke="#e6e8e2" />
                <XAxis dataKey="periodo" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="pares" fill="#175d49" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No hay ventas confirmadas para este periodo.</p>
        )}
      </section>
      <div className="catalog-grid">
        <section className="panel">
          <Field label="Ventas por">
            <select value={dimension} onChange={(e) => setDimension(e.target.value)}>
              {['marca', 'color', 'talla', 'procedencia', 'vendedor'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
          {[...dimensions]
            .sort(([, a], [, b]) => b - a)
            .map(([label, qty]) => (
              <div className="simple-row" key={label}>
                <span>{label}</span>
                <strong>{qty} pares</strong>
              </div>
            ))}
        </section>
        <section className="panel">
          <h2>Demanda e inventario</h2>
          <p className="small muted">
            Orden de mayor a menor rotación. Incluye productos sin ventas.
          </p>
          {ranking.map((r, i) => (
            <div className="simple-row" key={i}>
              <span>{r.producto}</span>
              <span>
                <strong>{r.vendidos}</strong> vendidos · {r.stock} en stock
              </span>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}

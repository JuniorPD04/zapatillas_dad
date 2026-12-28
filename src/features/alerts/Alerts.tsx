import { Link } from 'react-router-dom'
import { ArrowRight, ArrowRightLeft, PackageSearch, TriangleAlert } from 'lucide-react'
import { useBusiness } from '../../app/business'
import { nameOf, stock } from '../../lib/domain'
import type { Snapshot } from '../../types/domain'
export function getAlerts(data: Snapshot) {
  const stand = data.locations.find((l) => l.name === 'Puesto')?.id
  const warehouse = data.locations.find((l) => l.name === 'Almacén')?.id
  return data.products
    .filter((p) => !p.archived)
    .flatMap((p) => {
      const total = stock(data, p.id)
      const pending = data.order_items
        .filter(
          (i) =>
            i.product_id === p.id &&
            data.orders.some(
              (o) => o.id === i.order_id && ['pendiente', 'parcial'].includes(o.status),
            ),
        )
        .reduce((s, i) => s + Math.max(0, i.quantity - i.received), 0)
      if (total === 0)
        return [
          {
            product: p,
            type: pending ? 'Pendiente de recepción' : 'Comprar mercadería',
            detail: pending
              ? `Agotado · ${pending} pares por recibir`
              : 'Agotado en todo el negocio',
            icon: pending ? PackageSearch : TriangleAlert,
          },
        ]
      if (stand && warehouse && stock(data, p.id, stand) === 0 && stock(data, p.id, warehouse) > 0)
        return [
          {
            product: p,
            type: 'Trasladar al puesto',
            detail: `${stock(data, p.id, warehouse)} pares disponibles en almacén`,
            icon: ArrowRightLeft,
          },
        ]
      if (total <= p.min_stock)
        return [
          {
            product: p,
            type: 'Stock bajo',
            detail: `${total} pares · Mínimo ${p.min_stock}`,
            icon: TriangleAlert,
          },
        ]
      return []
    })
}
export function AlertsPage() {
  const data = useBusiness()
  const alerts = getAlerts(data)
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ANTICÍPATE A LO QUE FALTA</p>
          <h1>Alertas</h1>
          <p>Trasladar, comprar o recibir: cada aviso tiene su siguiente paso.</p>
        </div>
      </div>
      <section className="panel">
        {alerts.map((a) => (
          <div className="alert-row" key={a.product.id}>
            <div className="alert-icon">
              <a.icon size={22} />
            </div>
            <div>
              <span className="eyebrow">{a.type}</span>
              <h3>{nameOf(data, a.product)}</h3>
              <p className="small muted">{a.detail}</p>
            </div>
            <Link className="button" to="/buscar">
              <ArrowRight size={18} />
              <span className="sr-only">Buscar producto</span>
            </Link>
          </div>
        ))}
        {!alerts.length && <p>Todo en orden. No hay alertas de stock.</p>}
      </section>
    </>
  )
}

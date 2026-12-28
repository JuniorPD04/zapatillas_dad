import { useState } from 'react'
import { useBusiness } from '../../app/business'
import { useAuth } from '../auth/Auth'
import { ActionMessage, Field, Modal, useAction } from '../../components/ui'
import { downloadCsv, limaDate, nameOf } from '../../lib/domain'
export function HistoryPage() {
  const data = useBusiness()
  const { profile } = useAuth()
  const action = useAction()
  const [sale, setSale] = useState('')
  const [reason, setReason] = useState('')
  const [tab, setTab] = useState('ventas')
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">CADA OPERACIÓN CUENTA</p>
          <h1>Historial</h1>
          <p>
            {profile?.role === 'VENDEDOR'
              ? 'Tus ventas y movimientos.'
              : 'Ventas y movimientos de todo el negocio.'}
          </p>
        </div>
        {profile?.role !== 'VENDEDOR' && (
          <button
            onClick={() =>
              downloadCsv(
                'movimientos.csv',
                data.stock_movements.map((m) => ({ ...m, fecha_lima: limaDate(m.created_at) })),
              )
            }
          >
            Exportar movimientos
          </button>
        )}
      </div>
      <div className="tabs">
        <button aria-pressed={tab === 'ventas'} onClick={() => setTab('ventas')}>
          Ventas
        </button>
        <button aria-pressed={tab === 'movimientos'} onClick={() => setTab('movimientos')}>
          Movimientos
        </button>
      </div>
      <section className="panel">
        {tab === 'ventas'
          ? data.sales
              .toSorted((a, b) => b.created_at.localeCompare(a.created_at))
              .map((s) => (
                <div className="simple-row" key={s.id}>
                  <div>
                    <strong>
                      {data.sale_items
                        .filter((i) => i.sale_id === s.id)
                        .map(
                          (i) =>
                            `${i.quantity} × ${nameOf(
                              data,
                              data.products.find((p) => p.id === i.product_id)!,
                            )}`,
                        )
                        .join(', ')}
                    </strong>
                    <p className="muted small">
                      {limaDate(s.created_at)} ·{' '}
                      {data.profiles.find((p) => p.id === s.seller_id)?.display_name} · {s.status}
                    </p>
                  </div>
                  {profile?.role !== 'VENDEDOR' && s.status === 'confirmada' && (
                    <button onClick={() => setSale(s.id)}>Revertir</button>
                  )}
                </div>
              ))
          : data.stock_movements
              .toSorted((a, b) => b.created_at.localeCompare(a.created_at))
              .map((m) => (
                <div className="simple-row" key={m.id}>
                  <div>
                    <strong>
                      {m.kind} ·{' '}
                      {nameOf(
                        data,
                        data.products.find((p) => p.id === m.product_id)!,
                      )}
                    </strong>
                    <p className="small muted">
                      {limaDate(m.created_at)} ·{' '}
                      {data.locations.find((l) => l.id === m.location_id)?.name} ·{' '}
                      {data.profiles.find((p) => p.id === m.actor_id)?.display_name}
                      {m.reason ? ` · ${m.reason}` : ''}
                    </p>
                  </div>
                  <strong className={m.delta > 0 ? 'positive' : ''}>
                    {m.delta > 0 ? '+' : ''}
                    {m.delta}
                  </strong>
                </div>
              ))}
        {!(tab === 'ventas' ? data.sales : data.stock_movements).length && (
          <p>Todavía no hay registros.</p>
        )}
      </section>
      {sale && (
        <Modal title="Revertir venta" onClose={() => setSale('')}>
          <p>
            Se devolverán los pares a su ubicación original y se conservará la venta en el
            historial.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void action
                .run({ kind: 'reversion', sale_id: sale, reason })
                .then(() => {
                  setSale('')
                  setReason('')
                })
                .catch(() => {})
            }}
          >
            <Field label="Motivo de la corrección">
              <textarea
                required
                minLength={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
            <ActionMessage message={action.message} />
            <button className="primary full" disabled={action.isPending}>
              Confirmar reversión
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}

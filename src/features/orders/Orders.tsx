import { useState } from 'react'
import { Plus, Copy, PackageCheck } from 'lucide-react'
import { useBusiness } from '../../app/business'
import { ActionMessage, Empty, Field, Modal, useAction } from '../../components/ui'
import { limaDate, nameOf, positiveInteger } from '../../lib/domain'
import type { Order, Payload, Supplier } from '../../types/domain'
type Line = { product_id: string; quantity: number }
export function OrdersPage() {
  const data = useBusiness()
  const action = useAction()
  const [mode, setMode] = useState('')
  const [order, setOrder] = useState<Order | null>(null)
  const [supplier, setSupplier] = useState<Supplier | null>(null)
  const [copied, setCopied] = useState('')
  const status = {
    borrador: 'Borrador',
    pendiente: 'Pendiente',
    parcial: 'Parcialmente recibido',
    recibido: 'Recibido',
    cancelado: 'Cancelado',
  }
  async function copy(o: Order) {
    try {
      await navigator.clipboard.writeText(
        `Pedido a ${data.suppliers.find((s) => s.id === o.supplier_id)?.name}\n${data.order_items
          .filter((i) => i.order_id === o.id)
          .map(
            (i) =>
              `${nameOf(
                data,
                data.products.find((p) => p.id === i.product_id)!,
              )}: ${i.quantity} pares`,
          )
          .join('\n')}\n${o.note}`,
      )
      setCopied('Resumen copiado para compartir.')
    } catch {
      setCopied('No se pudo acceder al portapapeles. Revisa los permisos del navegador.')
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">LA PRÓXIMA MERCADERÍA</p>
          <h1>Pedidos</h1>
          <p>De tu proveedor al almacén, sin perder la cuenta.</p>
        </div>
        <div className="button-group">
          <button onClick={() => setMode('paquete')}>Crear paquete</button>
          <button className="primary" onClick={() => setMode('pedido')}>
            <Plus size={18} />
            Nuevo pedido
          </button>
        </div>
      </div>
      <div className="summary-strip">
        <div>
          <strong>
            {data.orders.filter((o) => ['pendiente', 'parcial'].includes(o.status)).length}
          </strong>
          <span>pedidos por recibir</span>
        </div>
        <div>
          <strong>
            {data.order_items
              .filter((i) =>
                data.orders.some(
                  (o) => o.id === i.order_id && ['pendiente', 'parcial'].includes(o.status),
                ),
              )
              .reduce((s, i) => s + Math.max(0, i.quantity - i.received), 0)}
          </strong>
          <span>pares pendientes</span>
        </div>
        <div>
          <strong>{data.package_templates.length}</strong>
          <span>paquetes guardados</span>
        </div>
      </div>
      <ActionMessage message={action.message || copied} />
      <section className="panel">
        <div className="section-heading">
          <h2>Proveedores</h2>
          <button
            onClick={() => {
              setSupplier(null)
              setMode('proveedor')
            }}
          >
            <Plus size={16} />
            Agregar
          </button>
        </div>
        <div className="tag-list">
          {data.suppliers.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSupplier(s)
                setMode('proveedor')
              }}
            >
              {s.name}
              {s.archived ? ' · Archivado' : ''}
            </button>
          ))}
        </div>
      </section>
      <div className="order-list">
        {data.orders
          .toSorted((a, b) => b.created_at.localeCompare(a.created_at))
          .map((o) => (
            <article className="panel" key={o.id}>
              <div className="section-heading">
                <div>
                  <span className={`badge ${o.status}`}>{status[o.status]}</span>
                  <h2>{data.suppliers.find((s) => s.id === o.supplier_id)?.name}</h2>
                  <p className="muted small">
                    {limaDate(o.created_at)} · {o.id.slice(0, 8)}
                  </p>
                </div>
                <button aria-label="Copiar resumen del pedido" onClick={() => void copy(o)}>
                  <Copy size={18} />
                </button>
              </div>
              {data.order_items
                .filter((i) => i.order_id === o.id)
                .map((i) => (
                  <div className="simple-row" key={i.id}>
                    <span>
                      {nameOf(
                        data,
                        data.products.find((p) => p.id === i.product_id)!,
                      )}
                    </span>
                    <strong>
                      {i.received} / {i.quantity} <small>pares</small>
                    </strong>
                  </div>
                ))}
              {o.note && <p className="muted small">{o.note}</p>}
              <div className="button-group">
                {o.status === 'borrador' && (
                  <button
                    disabled={action.isPending}
                    onClick={() =>
                      void action
                        .run({ kind: 'estado_pedido', id: o.id, status: 'pendiente' }, true)
                        .catch(() => {})
                    }
                  >
                    Marcar pendiente
                  </button>
                )}
                {['borrador', 'pendiente'].includes(o.status) && (
                  <button
                    disabled={action.isPending}
                    onClick={() => {
                      setOrder(o)
                      setMode('cancelar')
                    }}
                  >
                    Cancelar pedido
                  </button>
                )}
                {['pendiente', 'parcial'].includes(o.status) && (
                  <>
                    <button
                      className="primary"
                      onClick={() => {
                        setOrder(o)
                        setMode('recibir')
                      }}
                    >
                      <PackageCheck size={18} />
                      Recibir mercadería
                    </button>
                    <button
                      onClick={() => {
                        setOrder(o)
                        setMode('cerrar')
                      }}
                    >
                      Cerrar con diferencia
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
      </div>
      {!data.orders.length && (
        <Empty>
          Crea un pedido. Los pares entrarán al inventario cuando registres su recepción.
        </Empty>
      )}
      {['pedido', 'paquete'].includes(mode) && (
        <OrderEditor kind={mode} onClose={() => setMode('')} />
      )}
      {mode === 'proveedor' && <SupplierEditor initial={supplier} onClose={() => setMode('')} />}
      {mode === 'recibir' && order && <Receive order={order} onClose={() => setMode('')} />}
      {['cerrar', 'cancelar'].includes(mode) && order && (
        <CloseOrder order={order} cancel={mode === 'cancelar'} onClose={() => setMode('')} />
      )}
    </>
  )
}
function LineEditor({ lines, onChange }: { lines: Line[]; onChange: (lines: Line[]) => void }) {
  const data = useBusiness()
  const [product, setProduct] = useState('')
  const [qty, setQty] = useState('1')
  const [unit, setUnit] = useState('1')
  const [error, setError] = useState('')
  return (
    <>
      <div className="inline-fields">
        <Field label="Producto">
          <select value={product} onChange={(e) => setProduct(e.target.value)}>
            <option value="">Selecciona producto</option>
            {data.products
              .filter((p) => !p.archived)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {nameOf(data, p)} · {p.origin}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Cantidad">
          <input
            type="number"
            min="1"
            step="1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </Field>
        <Field label="Unidad">
          <select value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="1">Pares</option>
            <option value="12">Docenas</option>
          </select>
        </Field>
      </div>
      <button
        type="button"
        onClick={() => {
          const q = Number(qty) * Number(unit)
          if (!product || !positiveInteger.safeParse(q).success) {
            setError('Selecciona un producto y una cantidad entera positiva.')
            return
          }
          const prior = lines.find((l) => l.product_id === product)
          onChange(
            prior
              ? lines.map((l) =>
                  l.product_id === product ? { ...l, quantity: l.quantity + q } : l,
                )
              : [...lines, { product_id: product, quantity: q }],
          )
          setError('')
        }}
      >
        Agregar línea
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {lines.map((l) => (
        <div className="simple-row" key={l.product_id}>
          <span>
            {nameOf(
              data,
              data.products.find((p) => p.id === l.product_id)!,
            )}{' '}
            · <strong>{l.quantity} pares</strong>
          </span>
          <button
            type="button"
            aria-label={`Quitar ${nameOf(
              data,
              data.products.find((p) => p.id === l.product_id)!,
            )}`}
            onClick={() => onChange(lines.filter((i) => i.product_id !== l.product_id))}
          >
            Quitar
          </button>
        </div>
      ))}
    </>
  )
}
function OrderEditor({ kind, onClose }: { kind: string; onClose: () => void }) {
  const data = useBusiness()
  const action = useAction()
  const [lines, setLines] = useState<Line[]>([])
  const [name, setName] = useState('')
  const [supplier, setSupplier] = useState('')
  const [note, setNote] = useState('')
  const [template, setTemplate] = useState('')
  const [count, setCount] = useState('1')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('pendiente')
  return (
    <Modal title={kind === 'pedido' ? 'Crear pedido' : 'Guardar paquete surtido'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!lines.length) {
            setError('Agrega al menos un producto.')
            return
          }
          const payload: Payload =
            kind === 'pedido'
              ? { kind, supplier_id: supplier, note, status, items: lines }
              : { kind, name, items: lines }
          void action
            .run(payload, true)
            .then(onClose)
            .catch(() => {})
        }}
      >
        {kind === 'paquete' ? (
          <Field label="Nombre del paquete">
            <input
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
        ) : (
          <>
            <Field label="Proveedor">
              <select required value={supplier} onChange={(e) => setSupplier(e.target.value)}>
                <option value="">Selecciona proveedor</option>
                {data.suppliers
                  .filter((s) => !s.archived)
                  .map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Estado inicial">
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="pendiente">Pendiente</option>
                <option value="borrador">Borrador</option>
              </select>
            </Field>
            <div className="notice">
              <Field label="Usar paquete guardado">
                <select value={template} onChange={(e) => setTemplate(e.target.value)}>
                  <option value="">Selecciona paquete</option>
                  {data.package_templates.map((t) => (
                    <option value={t.id} key={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Número de paquetes">
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={count}
                  onChange={(e) => setCount(e.target.value)}
                />
              </Field>
              <button
                type="button"
                onClick={() => {
                  if (!template || !positiveInteger.safeParse(count).success) {
                    setError('Selecciona un paquete y una cantidad entera.')
                    return
                  }
                  const merged = new Map(lines.map((l) => [l.product_id, l.quantity]))
                  data.package_template_items
                    .filter((i) => i.template_id === template)
                    .forEach((i) =>
                      merged.set(
                        i.product_id,
                        (merged.get(i.product_id) ?? 0) + i.quantity * Number(count),
                      ),
                    )
                  setLines([...merged].map(([product_id, quantity]) => ({ product_id, quantity })))
                }}
              >
                Agregar paquetes
              </button>
            </div>
          </>
        )}
        <LineEditor lines={lines} onChange={setLines} />
        {kind === 'pedido' && (
          <Field label="Nota (opcional)">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <ActionMessage message={action.message} />
        <button className="primary full" disabled={action.isPending}>
          Guardar {kind}
        </button>
      </form>
    </Modal>
  )
}
function SupplierEditor({ initial, onClose }: { initial: Supplier | null; onClose: () => void }) {
  const action = useAction()
  const [name, setName] = useState(initial?.name ?? '')
  const [contact, setContact] = useState(initial?.contact ?? '')
  const [archived, setArchived] = useState(initial?.archived ?? false)
  return (
    <Modal title="Proveedor" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void action
            .run(
              {
                kind: 'proveedor',
                ...(initial ? { id: initial.id } : {}),
                name,
                contact,
                archived,
              },
              true,
            )
            .then(onClose)
            .catch(() => {})
        }}
      >
        <Field label="Nombre">
          <input required maxLength={150} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Contacto (opcional)">
          <input value={contact} onChange={(e) => setContact(e.target.value)} />
        </Field>
        <label className="check">
          <input
            type="checkbox"
            checked={archived}
            onChange={(e) => setArchived(e.target.checked)}
          />
          Archivar proveedor
        </label>
        <ActionMessage message={action.message} />
        <button className="primary full" disabled={action.isPending}>
          Guardar
        </button>
      </form>
    </Modal>
  )
}
function Receive({ order, onClose }: { order: Order; onClose: () => void }) {
  const data = useBusiness()
  const action = useAction()
  const items = data.order_items.filter((i) => i.order_id === order.id)
  const [quantities, setQuantities] = useState<Record<string, string>>({})
  const [location, setLocation] = useState(
    data.locations.find((l) => l.name === 'Almacén')?.id ?? '',
  )
  const [confirm, setConfirm] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const excess = items.some((i) => Number(quantities[i.product_id] ?? 0) + i.received > i.quantity)
  return (
    <Modal title="Recibir mercadería" onClose={onClose}>
      <p>Registra solo los pares que llegaron hoy. Puedes recibir el resto después.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const lines = items
            .filter((i) => Number(quantities[i.product_id] ?? 0) !== 0)
            .map((i) => ({ product_id: i.product_id, quantity: Number(quantities[i.product_id]) }))
          if (!lines.length || lines.some((l) => !positiveInteger.safeParse(l.quantity).success)) {
            setError('Ingresa al menos una cantidad entera positiva.')
            return
          }
          void action
            .run({
              kind: 'recepcion',
              order_id: order.id,
              location_id: location,
              items: lines,
              confirm_difference: confirm,
              reason,
            })
            .then(onClose)
            .catch(() => {})
        }}
      >
        <Field label="Recibir en">
          <select value={location} onChange={(e) => setLocation(e.target.value)}>
            {data.locations.map((l) => (
              <option value={l.id} key={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        {items.map((i) => (
          <Field
            key={i.id}
            label={`${nameOf(
              data,
              data.products.find((p) => p.id === i.product_id)!,
            )} · Faltan ${Math.max(0, i.quantity - i.received)}`}
          >
            <input
              type="number"
              step="1"
              min="0"
              placeholder="0"
              value={quantities[i.product_id] ?? ''}
              onChange={(e) => setQuantities((q) => ({ ...q, [i.product_id]: e.target.value }))}
            />
          </Field>
        ))}
        {excess && (
          <div className="notice">
            <label className="check">
              <input
                type="checkbox"
                required
                checked={confirm}
                onChange={(e) => setConfirm(e.target.checked)}
              />
              Confirmo la recepción de pares excedentes
            </label>
            <Field label="Motivo del excedente">
              <textarea
                required
                minLength={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <ActionMessage message={action.message} />
        <button className="primary full" disabled={action.isPending}>
          Confirmar recepción
        </button>
      </form>
    </Modal>
  )
}
function CloseOrder({
  order,
  cancel,
  onClose,
}: {
  order: Order
  cancel: boolean
  onClose: () => void
}) {
  const action = useAction()
  const [reason, setReason] = useState('')
  return (
    <Modal title={cancel ? 'Cancelar pedido' : 'Cerrar con diferencia'} onClose={onClose}>
      <p>
        {cancel
          ? 'El pedido dejará de figurar como mercadería pendiente.'
          : 'Confirma que no se recibirán los pares faltantes. El inventario conservará solo lo efectivamente recibido.'}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void action
            .run(
              {
                kind: 'estado_pedido',
                id: order.id,
                status: cancel ? 'cancelado' : 'recibido',
                confirm_difference: true,
                reason,
              },
              true,
            )
            .then(onClose)
            .catch(() => {})
        }}
      >
        <Field label="Justificación">
          <textarea
            required
            minLength={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        <ActionMessage message={action.message} />
        <button className="primary full" disabled={action.isPending}>
          Confirmar
        </button>
      </form>
    </Modal>
  )
}

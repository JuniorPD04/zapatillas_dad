import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowDownToLine,
  ArrowRightLeft,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Upload,
} from 'lucide-react'
import { useBusiness } from '../../app/business'
import { useAuth } from '../auth/Auth'
import { ActionMessage, Empty, Field, Modal, useAction } from '../../components/ui'
import {
  downloadCsv,
  nameOf,
  parseOpening,
  positiveInteger,
  search,
  stock,
  type Filters,
} from '../../lib/domain'
import type { Product } from '../../types/domain'
export function InventoryPage({ searchMode = false }: { searchMode?: boolean }) {
  const data = useBusiness()
  const { profile } = useAuth()
  const manager = profile?.role !== 'VENDEDOR'
  const [params] = useSearchParams()
  const [filters, setFilters] = useState<Filters>({
    text: params.get('q') ?? '',
    brand: '',
    color: '',
    origin: '',
    size: '',
    location: '',
    available: false,
  })
  const [operation, setOperation] = useState<{ product: Product; kind: string } | null>(null)
  const [opening, setOpening] = useState(false)
  const results = search(data, filters)
  const set = (key: keyof Filters, value: string | boolean) =>
    setFilters((f) => ({ ...f, [key]: value }))
  function exportStock() {
    downloadCsv(
      'inventario.csv',
      data.products.map((p) => ({
        product_id: p.id,
        producto: nameOf(data, p),
        procedencia: p.origin,
        archivado: p.archived,
        ...Object.fromEntries(data.locations.map((l) => [l.name, stock(data, p.id, l.id)])),
        total: stock(data, p.id),
      })),
    )
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            {searchMode ? 'ENCUENTRA EL PAR INDICADO' : 'EXISTENCIAS EN TIEMPO REAL'}
          </p>
          <h1>{searchMode ? 'Buscar zapatillas' : 'Inventario'}</h1>
          <p>Un catálogo. Dos ubicaciones. Todo a la vista.</p>
        </div>
        {manager && (
          <div className="button-group">
            <button onClick={exportStock}>
              <ArrowDownToLine size={18} />
              Exportar
            </button>
            <button onClick={() => setOpening(true)}>
              <Upload size={18} />
              Carga inicial
            </button>
          </div>
        )}
      </div>
      <div className="search-box">
        <Search size={23} />
        <input
          aria-label="Buscar zapatillas"
          placeholder="Busca marca, color, talla o procedencia…"
          value={filters.text}
          onChange={(e) => set('text', e.target.value)}
        />
        <SlidersHorizontal size={20} />
      </div>
      <section className="filters" aria-label="Filtros de inventario">
        <Field label="Talla">
          <select value={filters.size} onChange={(e) => set('size', e.target.value)}>
            <option value="">Todas las tallas</option>
            {data.sizes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} · {s.system}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Marca">
          <select value={filters.brand} onChange={(e) => set('brand', e.target.value)}>
            <option value="">Todas las marcas</option>
            {data.brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Color">
          <select value={filters.color} onChange={(e) => set('color', e.target.value)}>
            <option value="">Todos los colores</option>
            {data.colors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Procedencia">
          <select value={filters.origin} onChange={(e) => set('origin', e.target.value)}>
            <option value="">Todas</option>
            <option value="nacional">Nacional</option>
            <option value="importada">Importada</option>
          </select>
        </Field>
        <Field label="Ubicación">
          <select value={filters.location} onChange={(e) => set('location', e.target.value)}>
            <option value="">Todo el negocio</option>
            {data.locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <label className="check">
          <input
            type="checkbox"
            checked={filters.available}
            onChange={(e) => set('available', e.target.checked)}
          />
          Solo disponibles
        </label>
      </section>
      <div className="section-heading">
        <h2>{results.length} productos</h2>
        <span className="muted small">Las cantidades representan pares</span>
      </div>
      {filters.size && (
        <p className="notice small">
          También mostramos tallas cercanas del mismo producto y otras opciones en la talla
          solicitada. Una talla cercana requiere probarse; no garantiza el ajuste.
        </p>
      )}
      <div className="product-list">
        {results.map(({ product: p, distance }) => (
          <article className="product-row" key={p.id}>
            <div className="size-tile">
              {data.sizes.find((s) => s.id === p.size_id)?.label}
              <small>{data.sizes.find((s) => s.id === p.size_id)?.system}</small>
            </div>
            <div className="product-name">
              <h3>
                {data.brands.find((b) => b.id === p.brand_id)?.name}{' '}
                <span>{data.colors.find((c) => c.id === p.color_id)?.name}</span>
              </h3>
              <span className="muted small">
                {p.origin === 'nacional' ? 'Nacional' : 'Importada'}
                {distance > 0 ? ` · Talla cercana (±${distance})` : ''}
              </span>
            </div>
            <div className="stock-pair">
              {data.locations.map((l) => (
                <div key={l.id}>
                  <small>{l.name}</small>
                  <strong className={stock(data, p.id, l.id) === 0 ? 'zero' : ''}>
                    {stock(data, p.id, l.id)}
                  </strong>
                </div>
              ))}
              <div className="total">
                <small>Total</small>
                <strong>{stock(data, p.id)}</strong>
              </div>
            </div>
            <div className="row-actions">
              <button
                className="primary"
                disabled={!stock(data, p.id)}
                onClick={() => setOperation({ product: p, kind: 'venta' })}
              >
                <ShoppingBag size={17} />
                Vender
              </button>
              <button
                aria-label={`Trasladar ${nameOf(data, p)}`}
                disabled={!stock(data, p.id)}
                onClick={() => setOperation({ product: p, kind: 'traslado' })}
              >
                <ArrowRightLeft size={18} />
              </button>
              {manager && (
                <button onClick={() => setOperation({ product: p, kind: 'ingreso' })}>
                  Ingreso
                </button>
              )}
              {manager && (
                <button onClick={() => setOperation({ product: p, kind: 'ajuste' })}>Ajuste</button>
              )}
            </div>
          </article>
        ))}
      </div>
      {!results.length && (
        <Empty>
          No hay productos con estos filtros. Revisa la búsqueda o agrega productos en Catálogo.
        </Empty>
      )}
      {operation && (
        <StockModal
          product={operation.product}
          kind={operation.kind}
          onClose={() => setOperation(null)}
        />
      )}
      {opening && <OpeningModal onClose={() => setOpening(false)} />}
    </>
  )
}
export function StockModal({
  product,
  kind,
  onClose,
}: {
  product: Product
  kind: string
  onClose: () => void
}) {
  const data = useBusiness()
  const action = useAction()
  const [location, setLocation] = useState(
    data.locations.find((l) => (kind === 'traslado' ? l.name === 'Almacén' : l.name === 'Puesto'))
      ?.id ?? '',
  )
  const [to, setTo] = useState(data.locations.find((l) => l.name === 'Puesto')?.id ?? '')
  const [quantity, setQuantity] = useState('1')
  const [reason, setReason] = useState('')
  const [validation, setValidation] = useState('')
  const title =
    kind === 'venta'
      ? 'Registrar venta'
      : kind === 'traslado'
        ? 'Trasladar pares'
        : kind === 'ajuste'
          ? 'Ajustar existencias'
          : 'Ingresar mercadería'
  function submit(e: FormEvent) {
    e.preventDefault()
    const q = Number(quantity)
    setValidation('')
    if (
      kind === 'ajuste'
        ? !Number.isSafeInteger(q) || q === 0
        : !positiveInteger.safeParse(q).success
    ) {
      setValidation('Ingresa una cantidad entera válida.')
      return
    }
    if (kind === 'traslado' && location === to) {
      setValidation('Selecciona ubicaciones diferentes.')
      return
    }
    void action
      .run({
        kind,
        product_id: product.id,
        location_id: location,
        to_location_id: to,
        quantity: q,
        reason,
      })
      .then(onClose)
      .catch(() => {})
  }
  return (
    <Modal title={title} onClose={onClose}>
      <p>{nameOf(data, product)}</p>
      <form onSubmit={submit}>
        <Field label={kind === 'venta' ? 'Vender desde' : 'Ubicación de origen'}>
          <select required value={location} onChange={(e) => setLocation(e.target.value)}>
            {data.locations.map((l) => (
              <option value={l.id} key={l.id}>
                {l.name} · {stock(data, product.id, l.id)} pares
              </option>
            ))}
          </select>
        </Field>
        {kind === 'traslado' && (
          <Field label="Ubicación de destino">
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {data.locations.map((l) => (
                <option value={l.id} key={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field
          label={
            kind === 'ajuste' ? 'Diferencia en pares (negativa para retirar)' : 'Cantidad de pares'
          }
        >
          <input
            required
            type="number"
            step="1"
            min={kind === 'ajuste' ? undefined : 1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </Field>
        {kind === 'ajuste' && (
          <Field label="Justificación">
            <textarea
              required
              minLength={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        )}
        {validation && (
          <p role="alert" className="error">
            {validation}
          </p>
        )}
        <ActionMessage message={action.message} />
        <button className="primary full" disabled={action.isPending || !navigator.onLine}>
          {action.isPending ? 'Confirmando…' : title}
        </button>
        <p className="small muted">La operación se registra cuando el servidor la confirma.</p>
      </form>
    </Modal>
  )
}
function OpeningModal({ onClose }: { onClose: () => void }) {
  const data = useBusiness()
  const action = useAction()
  const [rows, setRows] = useState<ReturnType<typeof parseOpening>>([])
  const [error, setError] = useState('')
  return (
    <Modal title="Carga inicial por CSV" onClose={onClose}>
      <p>
        Solo para productos y ubicaciones sin historial. Columnas: product_id, location_id,
        quantity. Se crearán movimientos de apertura.
      </p>
      <button
        onClick={() =>
          downloadCsv(
            'plantilla-apertura.csv',
            data.products
              .filter((p) => !p.archived)
              .flatMap((p) =>
                data.locations.map((l) => ({ product_id: p.id, location_id: l.id, quantity: 1 })),
              ),
          )
        }
      >
        Descargar plantilla con identificadores
      </button>
      <label>
        Archivo CSV
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            setRows([])
            setError('')
            try {
              const file = e.target.files?.[0]
              if (file) {
                if (file.size > 1024 * 1024) throw new Error('El archivo supera 1 MB.')
                setRows(parseOpening(await file.text(), data))
              }
            } catch (err) {
              setError((err as Error).message)
            }
          }}
        />
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {rows.length > 0 && (
        <>
          <h3>Vista previa · {rows.length} filas</h3>
          <div className="preview">
            {rows.map((r) => (
              <p key={r.product_id + r.location_id}>
                {nameOf(
                  data,
                  data.products.find((p) => p.id === r.product_id)!,
                )}{' '}
                · {data.locations.find((l) => l.id === r.location_id)?.name}:{' '}
                <strong>{r.quantity} pares</strong>
              </p>
            ))}
          </div>
          <button
            className="primary full"
            disabled={action.isPending}
            onClick={() =>
              void action
                .run({ kind: 'apertura', items: rows })
                .then(onClose)
                .catch(() => {})
            }
          >
            Confirmar apertura de {rows.reduce((s, r) => s + r.quantity, 0)} pares
          </button>
        </>
      )}
      <ActionMessage message={action.message} />
    </Modal>
  )
}

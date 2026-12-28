import { useState, type FormEvent } from 'react'
import { Plus, Pencil } from 'lucide-react'
import { useBusiness } from '../../app/business'
import { ActionMessage, Field, Modal, useAction } from '../../components/ui'
import { nameOf } from '../../lib/domain'
import type { Payload } from '../../types/domain'
export function CatalogPage() {
  const data = useBusiness()
  const [editing, setEditing] = useState<Payload | null>(null)
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ORGANIZA TU MERCADERÍA</p>
          <h1>Catálogo</h1>
          <p>Productos, marcas, colores y tallas configurables.</p>
        </div>
        <button className="primary" onClick={() => setEditing({ kind: 'producto' })}>
          <Plus size={18} />
          Nuevo producto
        </button>
      </div>
      <div className="catalog-grid">
        {(
          [
            { kind: 'marca', title: 'Marcas', rows: data.brands },
            { kind: 'color', title: 'Colores', rows: data.colors },
            {
              kind: 'talla',
              title: 'Tallas',
              rows: data.sizes.map((s) => ({ ...s, name: `${s.label} · ${s.system}` })),
            },
          ] as const
        ).map((group) => (
          <section className="panel" key={group.kind}>
            <div className="section-heading">
              <h2>{group.title}</h2>
              <button
                aria-label={`Agregar ${group.title}`}
                onClick={() => setEditing({ kind: group.kind })}
              >
                <Plus size={17} />
              </button>
            </div>
            <div className="tag-list">
              {group.rows.map((r) => (
                <button key={r.id} onClick={() => setEditing({ ...r, kind: group.kind })}>
                  {r.name}
                  <Pencil size={12} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <section className="panel">
        <h2>Productos registrados</h2>
        {data.products.length === 0 && <p>Crea primero una marca, un color y una talla.</p>}
        {data.products.map((p) => (
          <div className="simple-row" key={p.id}>
            <span>
              {nameOf(data, p)}
              <small className="muted">
                {' '}
                · {p.origin} · Mínimo {p.min_stock} {p.archived ? ' · Archivado' : ''}
              </small>
            </span>
            <button onClick={() => setEditing({ ...p, kind: 'producto' })}>Editar</button>
          </div>
        ))}
      </section>
      {editing && <CatalogModal initial={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
function CatalogModal({ initial, onClose }: { initial: Payload; onClose: () => void }) {
  const data = useBusiness()
  const action = useAction()
  const [values, setValues] = useState<Payload>({
    origin: 'nacional',
    min_stock: 2,
    archived: false,
    system: 'EU',
    ...initial,
  })
  const kind = String(values.kind)
  const change = (k: string, v: unknown) => setValues((s) => ({ ...s, [k]: v }))
  function submit(e: FormEvent) {
    e.preventDefault()
    void action
      .run(values, true)
      .then(onClose)
      .catch(() => {})
  }
  return (
    <Modal title={`${initial.id ? 'Editar' : 'Crear'} ${kind}`} onClose={onClose}>
      <form onSubmit={submit}>
        {kind === 'producto' ? (
          <>
            <Field label="Marca">
              <select
                required
                value={String(values.brand_id ?? '')}
                onChange={(e) => change('brand_id', e.target.value)}
              >
                <option value="">Selecciona</option>
                {data.brands.map((b) => (
                  <option value={b.id} key={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Color">
              <select
                required
                value={String(values.color_id ?? '')}
                onChange={(e) => change('color_id', e.target.value)}
              >
                <option value="">Selecciona</option>
                {data.colors.map((b) => (
                  <option value={b.id} key={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Talla">
              <select
                required
                value={String(values.size_id ?? '')}
                onChange={(e) => change('size_id', e.target.value)}
              >
                <option value="">Selecciona</option>
                {data.sizes.map((b) => (
                  <option value={b.id} key={b.id}>
                    {b.label} · {b.system}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Procedencia">
              <select
                value={String(values.origin)}
                onChange={(e) => change('origin', e.target.value)}
              >
                <option value="nacional">Nacional</option>
                <option value="importada">Importada</option>
              </select>
            </Field>
            <Field label="Stock mínimo total">
              <input
                type="number"
                min="0"
                step="1"
                required
                value={String(values.min_stock)}
                onChange={(e) => change('min_stock', Number(e.target.value))}
              />
            </Field>
            <label className="check">
              <input
                type="checkbox"
                checked={Boolean(values.archived)}
                onChange={(e) => change('archived', e.target.checked)}
              />
              Archivar producto
            </label>
          </>
        ) : kind === 'talla' ? (
          <>
            <Field label="Sistema de tallas">
              <input
                required
                maxLength={40}
                value={String(values.system ?? '')}
                onChange={(e) => change('system', e.target.value)}
              />
            </Field>
            <Field label="Talla">
              <input
                required
                maxLength={30}
                value={String(values.label ?? '')}
                onChange={(e) => change('label', e.target.value)}
              />
            </Field>
            <Field label="Valor comparable (opcional)">
              <input
                type="number"
                step="any"
                value={String(values.numeric_value ?? '')}
                onChange={(e) => change('numeric_value', e.target.value)}
              />
            </Field>
            <p className="small muted">
              Solo se sugieren tallas cercanas dentro del mismo sistema y con valor comparable.
            </p>
          </>
        ) : (
          <Field label="Nombre">
            <input
              required
              maxLength={100}
              value={String(values.name ?? '')}
              onChange={(e) => change('name', e.target.value)}
            />
          </Field>
        )}
        <ActionMessage message={action.message} />
        <button className="primary full" disabled={action.isPending}>
          Guardar
        </button>
      </form>
    </Modal>
  )
}

import { useState } from 'react'
import { useBusiness } from '../../app/business'
import { useAuth } from '../auth/Auth'
import { ActionMessage, Field, Modal, useAction } from '../../components/ui'
import type { Profile, Role } from '../../types/domain'
export function UsersPage() {
  const data = useBusiness()
  const { profile } = useAuth()
  const action = useAction()
  const [editing, setEditing] = useState<Partial<Profile> | null>(null)
  const [distance, setDistance] = useState(String(data.settings[0]?.max_size_distance ?? 2))
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ACCESO AL NEGOCIO</p>
          <h1>Usuarios y configuración</h1>
          <p>Los permisos se validan en la base de datos en cada operación.</p>
        </div>
        <button className="primary" onClick={() => setEditing({ role: 'VENDEDOR', active: true })}>
          Asignar cuenta existente
        </button>
      </div>
      <div className="notice">
        <h3>Crear o invitar una cuenta</h3>
        <p>
          Crea la cuenta desde Authentication → Users en el panel de Supabase, copia su UUID y
          asígnale un perfil aquí. El registro público debe permanecer deshabilitado.
        </p>
      </div>
      <section className="panel">
        {data.profiles.map((p) => (
          <div className="simple-row" key={p.id}>
            <div>
              <strong>{p.display_name}</strong>
              <p className="muted small">
                {p.role} · {p.active ? 'Activo' : 'Desactivado'}
              </p>
            </div>
            <button disabled={p.id === profile?.id} onClick={() => setEditing(p)}>
              Editar acceso
            </button>
          </div>
        ))}
      </section>
      <section className="panel">
        <h2>Búsqueda de tallas cercanas</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void action
              .run({ kind: 'configuracion', max_size_distance: Number(distance) }, true)
              .catch(() => {})
          }}
        >
          <Field label="Distancia máxima (0 a 5)">
            <input
              type="number"
              min="0"
              max="5"
              step="0.5"
              required
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
            />
          </Field>
          <button disabled={action.isPending}>Guardar configuración</button>
          <ActionMessage message={action.message} />
        </form>
      </section>
      {editing && <UserModal initial={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
function UserModal({ initial, onClose }: { initial: Partial<Profile>; onClose: () => void }) {
  const [value, setValue] = useState(initial)
  const action = useAction()
  return (
    <Modal title="Acceso de usuario" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void action
            .run({ ...value, kind: 'usuario' }, true)
            .then(onClose)
            .catch(() => {})
        }}
      >
        <Field label="UUID de Authentication">
          <input
            required
            pattern="[0-9a-fA-F-]{36}"
            disabled={Boolean(initial.id)}
            value={value.id ?? ''}
            onChange={(e) => setValue((v) => ({ ...v, id: e.target.value }))}
          />
        </Field>
        <Field label="Nombre">
          <input
            required
            maxLength={100}
            value={value.display_name ?? ''}
            onChange={(e) => setValue((v) => ({ ...v, display_name: e.target.value }))}
          />
        </Field>
        <Field label="Rol">
          <select
            value={value.role}
            onChange={(e) => setValue((v) => ({ ...v, role: e.target.value as Role }))}
          >
            {['VENDEDOR', 'PROPIETARIO', 'ADMINISTRADOR'].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <label className="check">
          <input
            type="checkbox"
            checked={value.active ?? true}
            onChange={(e) => setValue((v) => ({ ...v, active: e.target.checked }))}
          />
          Acceso activo
        </label>
        <p className="small muted">
          Desactivar impide consultas y operaciones aunque la sesión siga abierta. Para cerrar
          también las sesiones de Auth, revócalas desde el panel de Supabase.
        </p>
        <ActionMessage message={action.message} />
        <button className="primary full" disabled={action.isPending}>
          Guardar acceso
        </button>
      </form>
    </Modal>
  )
}

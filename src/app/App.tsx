import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRegisterSW } from 'virtual:pwa-register/react'
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  ChartNoAxesCombined,
  ChevronRight,
  ClipboardList,
  House,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  WifiOff,
  X,
} from 'lucide-react'
import { Login, useAuth } from '../features/auth/Auth'
import { client, fetchSnapshot, friendlyError } from '../lib/supabase'
import { BusinessContext, useBusiness } from './business'
import { AlertsPage, getAlerts } from '../features/alerts/Alerts'
import { businessDay, limaDate, nameOf, stock } from '../lib/domain'
const Analytics = lazy(() => import('../features/analytics/Analytics'))
const InventoryPage = lazy(() =>
  import('../features/inventory/Inventory').then((m) => ({ default: m.InventoryPage })),
)
const CatalogPage = lazy(() =>
  import('../features/catalog/Catalog').then((m) => ({ default: m.CatalogPage })),
)
const HistoryPage = lazy(() =>
  import('../features/sales/History').then((m) => ({ default: m.HistoryPage })),
)
const OrdersPage = lazy(() =>
  import('../features/orders/Orders').then((m) => ({ default: m.OrdersPage })),
)
const UsersPage = lazy(() =>
  import('../features/users/Users').then((m) => ({ default: m.UsersPage })),
)
function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}
export function App() {
  const { session, profile, loading, error, refresh } = useAuth()
  const cache = useQueryClient()
  const online = useOnline()
  const [menu, setMenu] = useState(false)
  const {
    needRefresh: [needsUpdate],
    updateServiceWorker,
  } = useRegisterSW()
  const manager = Boolean(profile && profile.role !== 'VENDEDOR')
  const query = useQuery({
    queryKey: ['business', session?.user.id, profile?.role],
    queryFn: () => fetchSnapshot(manager),
    enabled: Boolean(profile?.active) && online,
    refetchInterval: 30000,
  })
  if (!online)
    return (
      <main className="center-state">
        <WifiOff size={34} />
        <h1>Sin conexión</h1>
        <p>Conéctate a Internet para consultar existencias y registrar operaciones.</p>
        <p>No se guardan ventas pendientes en este teléfono.</p>
      </main>
    )
  if (loading)
    return (
      <main className="center-state" role="status">
        Preparando tu espacio…
      </main>
    )
  if (!session) return <Login />
  if (!profile || !profile.active)
    return (
      <main className="center-state">
        <h1>Acceso pendiente</h1>
        <p>{error || 'Solicita acceso al administrador.'}</p>
        <button onClick={refresh}>Volver a comprobar</button>
        <button onClick={() => void client().auth.signOut()}>Cerrar sesión</button>
      </main>
    )
  const navigation = [
    { to: '/', label: 'Inicio', icon: House },
    { to: '/buscar', label: 'Buscar', icon: Search },
    { to: '/inventario', label: 'Inventario', icon: Boxes },
    { to: '/historial', label: 'Historial', icon: ClipboardList },
    { to: '/alertas', label: 'Alertas', icon: Bell },
    ...(manager
      ? [
          { to: '/catalogo', label: 'Catálogo', icon: Package },
          { to: '/pedidos', label: 'Pedidos', icon: ShoppingBag },
          { to: '/estadisticas', label: 'Estadísticas', icon: ChartNoAxesCombined },
        ]
      : []),
    ...(profile.role === 'ADMINISTRADOR'
      ? [{ to: '/usuarios', label: 'Configuración', icon: Settings }]
      : []),
  ]
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Saltar al contenido
      </a>
      <aside className={menu ? 'sidebar open' : 'sidebar'}>
        <Link to="/" className="wordmark">
          <span className="brand-mark">a.</span>almacén
        </Link>
        <div className="workspace-label">TU ESPACIO DE TRABAJO</div>
        <nav aria-label="Navegación principal">
          {navigation.map((n) => (
            <NavLink end={n.to === '/'} key={n.to} to={n.to} onClick={() => setMenu(false)}>
              <n.icon size={20} />
              {n.label}
              {n.to === '/alertas' && query.data && (
                <span className="nav-count">{getAlerts(query.data).length}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="avatar">{profile.display_name.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{profile.display_name}</strong>
            <small>
              {profile.role === 'VENDEDOR'
                ? 'Vendedor'
                : profile.role === 'PROPIETARIO'
                  ? 'Propietario'
                  : 'Administrador'}
            </small>
          </div>
          <button
            aria-label="Cerrar sesión"
            className="icon-button"
            onClick={async () => {
              await client().auth.signOut()
              cache.clear()
            }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <div className="content-shell">
        <header className="topbar">
          <div className="button-group">
            <button
              className="mobile-menu icon-button"
              aria-label={menu ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
            <span>Inventario de zapatillas</span>
          </div>
          <div className="button-group">
            <span className="connection">{online ? 'En línea' : 'Sin conexión'}</span>
            <button
              className="icon-button"
              aria-label="Actualizar inventario"
              onClick={() => void query.refetch()}
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </header>
        <main id="main" className="main-content">
          {needsUpdate && (
            <div className="notice update-banner">
              Hay una nueva versión disponible. Termina tus operaciones antes de actualizar.
              <button onClick={() => void updateServiceWorker(true)}>Actualizar aplicación</button>
            </div>
          )}
          {!online ? (
            <section className="empty">
              <WifiOff size={34} />
              <h1>Sin conexión</h1>
              <p>Conéctate a Internet para consultar existencias y registrar operaciones.</p>
              <p>No se guardan ventas pendientes en este teléfono.</p>
            </section>
          ) : query.isError ? (
            <section className="empty" role="alert">
              <h1>No pudimos actualizar los datos</h1>
              <p>{friendlyError(query.error)}</p>
              <button
                onClick={() => {
                  refresh()
                  void query.refetch()
                }}
              >
                Reintentar
              </button>
            </section>
          ) : !query.data ? (
            <div role="status" className="empty">
              Consultando el negocio…
            </div>
          ) : (
            <BusinessContext.Provider value={query.data}>
              <Suspense fallback={<p role="status">Cargando sección…</p>}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/buscar" element={<InventoryPage searchMode />} />
                  <Route path="/inventario" element={<InventoryPage />} />
                  <Route path="/historial" element={<HistoryPage />} />
                  <Route path="/alertas" element={<AlertsPage />} />
                  {manager && (
                    <>
                      <Route path="/catalogo" element={<CatalogPage />} />
                      <Route path="/pedidos" element={<OrdersPage />} />
                      <Route path="/estadisticas" element={<Analytics />} />
                    </>
                  )}
                  {profile.role === 'ADMINISTRADOR' && (
                    <Route path="/usuarios" element={<UsersPage />} />
                  )}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BusinessContext.Provider>
          )}
        </main>
        <footer className="app-footer">
          Almacén <span>Todo en su lugar.</span>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Navegación móvil">
        {navigation.slice(0, 5).map((n) => (
          <NavLink end={n.to === '/'} key={n.to} to={n.to}>
            <n.icon size={21} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
function Home() {
  const navigate = useNavigate()
  const data = useBusiness()
  const { profile } = useAuth()
  const manager = profile?.role !== 'VENDEDOR'
  const today = businessDay(new Date().toISOString())
  const sales = data.sales.filter(
    (s) => s.status === 'confirmada' && businessDay(s.created_at) === today,
  )
  const ids = new Set(sales.map((s) => s.id))
  const sold = data.sale_items.filter((i) => ids.has(i.sale_id)).reduce((s, i) => s + i.quantity, 0)
  const alerts = getAlerts(data)
  const [text, setText] = useState('')
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">VAMOS CON EL DÍA</p>
          <h1>
            Hola, {profile?.display_name.split(' ')[0]}
            <span className="heading-dot">.</span>
          </h1>
          <p>Tu negocio en orden, un par a la vez.</p>
        </div>
        <span className="date-label">
          {new Intl.DateTimeFormat('es-PE', {
            timeZone: 'America/Lima',
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          }).format(new Date())}
        </span>
      </div>
      <section className="home-search">
        <div>
          <span className="eyebrow">MENOS BUSCAR, MÁS VENDER</span>
          <h2>¿Qué zapatillas necesitas?</h2>
          <p>Encuentra una talla, revisa el stock y registra la venta.</p>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              navigate(`/buscar?q=${encodeURIComponent(text)}`)
            }}
          >
            <Search size={22} />
            <input
              aria-label="Buscar desde inicio"
              placeholder="Prueba con Cacy, negro, 39…"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="primary" type="submit">
              Buscar
              <ArrowRight size={17} />
            </button>
          </form>
        </div>
        <div className="search-art" aria-hidden="true">
          <Boxes size={114} strokeWidth={1} />
        </div>
      </section>
      <section className="home-metrics" aria-label="Resumen del negocio">
        <div>
          <span>Pares disponibles</span>
          <strong>{data.inventory.reduce((s, i) => s + i.quantity, 0)}</strong>
          <small>{data.products.filter((p) => !p.archived).length} productos activos</small>
        </div>
        {data.locations.map((l) => (
          <div key={l.id}>
            <span>En {l.name.toLowerCase()}</span>
            <strong>
              {data.inventory
                .filter((i) => i.location_id === l.id)
                .reduce((s, i) => s + i.quantity, 0)}
            </strong>
            <small>Pares listos para vender</small>
          </div>
        ))}
        <div>
          <span>{manager ? 'Vendidos hoy' : 'Tus pares vendidos hoy'}</span>
          <strong>{sold}</strong>
          <small>Solo ventas confirmadas</small>
        </div>
      </section>
      <div className="home-columns">
        <section className="panel">
          <div className="section-heading">
            <h2>
              Lo que necesita atención <span className="count">{alerts.length}</span>
            </h2>
            <Link to="/alertas">
              Ver todo <ChevronRight size={16} />
            </Link>
          </div>
          {alerts.slice(0, 4).map((a) => (
            <Link to="/buscar" className="alert-row" key={a.product.id}>
              <span className="alert-icon">
                <a.icon size={21} />
              </span>
              <div>
                <strong>{nameOf(data, a.product)}</strong>
                <p className="small muted">
                  {a.type} · {a.detail}
                </p>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          ))}
          {!alerts.length && <p className="empty">Todo en orden. Tu inventario está al día.</p>}
        </section>
        <section className="panel quick-actions">
          <h2>A la mano</h2>
          <Link to="/buscar">
            <span>
              <ShoppingBag size={21} />
              Registrar una venta
            </span>
            <ArrowUpRight size={18} />
          </Link>
          <Link to="/inventario">
            <span>
              <Boxes size={21} />
              Trasladar mercadería
            </span>
            <ArrowUpRight size={18} />
          </Link>
          {manager && (
            <Link to="/inventario">
              <span>
                <Package size={21} />
                Ingresar pares
              </span>
              <ArrowUpRight size={18} />
            </Link>
          )}
          <Link to="/historial">
            <span>
              <ClipboardList size={21} />
              Consultar movimientos
            </span>
            <ArrowUpRight size={18} />
          </Link>
          <div className="tip">
            <strong>Cada par cuenta.</strong>
            <p>Registra los movimientos en el momento para mantener el stock al día.</p>
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="section-heading">
          <h2>Últimos movimientos</h2>
          <Link to="/historial">
            Ver historial <ChevronRight size={16} />
          </Link>
        </div>
        {data.stock_movements
          .toSorted((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(0, 5)
          .map((m) => (
            <div className="simple-row" key={m.id}>
              <div>
                <strong>
                  {nameOf(
                    data,
                    data.products.find((p) => p.id === m.product_id)!,
                  )}
                </strong>
                <p className="small muted">
                  {m.kind} · {data.locations.find((l) => l.id === m.location_id)?.name} ·{' '}
                  {limaDate(m.created_at)}
                </p>
              </div>
              <strong className={m.delta > 0 ? 'positive' : ''}>
                {m.delta > 0 ? '+' : ''}
                {m.delta}
              </strong>
            </div>
          ))}
        {!data.stock_movements.length && (
          <p className="empty">
            Aún no hay movimientos.{' '}
            {manager
              ? 'Empieza creando productos y registrando su carga inicial.'
              : 'El administrador preparará el inventario.'}
          </p>
        )}
      </section>
      <div className="small muted">
        {data.products.filter((p) => !p.archived && stock(data, p.id) === 0).length} productos
        agotados en todo el negocio.
      </div>
    </>
  )
}

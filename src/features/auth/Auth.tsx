import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { client, configured, friendlyError, supabase } from '../../lib/supabase'
import type { Profile } from '../../types/domain'
const AuthContext = createContext<{
  session: Session | null
  profile: Profile | null
  loading: boolean
  error: string
  refresh: () => void
}>({ session: null, profile: null, loading: true, error: '', refresh: () => {} })
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(configured)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const cache = useQueryClient()
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setProfile(null)
      setLoading(Boolean(next))
      cache.clear()
      if (!next) setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [cache])
  useEffect(() => {
    if (!session) return
    let alive = true
    const load = async () => {
      const { data, error } = await client()
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle()
      if (!alive) return
      setProfile(data as Profile | null)
      setLoading(false)
      setError(
        error
          ? 'No se pudo consultar tu acceso.'
          : !data
            ? 'Tu cuenta no tiene un perfil activo. Solicita acceso al administrador.'
            : '',
      )
      if (!data) cache.clear()
    }
    void load()
    const timer = setInterval(() => void load(), 60000)
    const reconnect = () => void load()
    window.addEventListener('online', reconnect)
    return () => {
      alive = false
      clearInterval(timer)
      window.removeEventListener('online', reconnect)
    }
  }, [session, version, cache])
  return (
    <AuthContext.Provider
      value={{ session, profile, loading, error, refresh: () => setVersion((v) => v + 1) }}
    >
      {children}
    </AuthContext.Provider>
  )
}
export const useAuth = () => useContext(AuthContext)
const loginSchema = z.object({
  email: z.email('Escribe un correo válido.'),
  password: z.string().min(1, 'Escribe tu contraseña.'),
})
export function Login() {
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) })
  return (
    <main className="login">
      <div className="login-story">
        <span className="brand-mark">a.</span>
        <p className="eyebrow">TU NEGOCIO, EN ORDEN</p>
        <h1>
          Cada par
          <br />
          en su lugar.
        </h1>
        <p>
          El inventario del puesto y del almacén,
          <br />
          siempre a la mano.
        </p>
        <div className="location-tag">Almacén / Gestión de zapatillas</div>
      </div>
      <section className="login-panel">
        <div>
          <span className="eyebrow">BIENVENIDO A ALMACÉN</span>
          <h2>Continuemos el día.</h2>
          <p>Ingresa con la cuenta de tu negocio.</p>
          {!configured ? (
            <div className="notice">
              <h3>Conecta tu negocio</h3>
              <p>
                Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en .env.local, aplica
                las migraciones y reinicia la aplicación. Encontrarás los pasos en README.md.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(async (values) => {
                setError('')
                const { error } = await client().auth.signInWithPassword(values)
                if (error) setError(friendlyError(error))
              })}
            >
              <label>
                Correo electrónico
                <input type="email" autoComplete="username" {...register('email')} />
              </label>
              {errors.email && <p role="alert">{errors.email.message}</p>}
              <label>
                Contraseña
                <input type="password" autoComplete="current-password" {...register('password')} />
              </label>
              {errors.password && <p role="alert">{errors.password.message}</p>}
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button className="primary full" disabled={isSubmitting}>
                {isSubmitting ? 'Ingresando…' : 'Ingresar al negocio'}
              </button>
            </form>
          )}
          <p className="muted small">El acceso lo administra el propietario del negocio.</p>
        </div>
        <footer>Hecho para trabajar a tu ritmo.</footer>
      </section>
    </main>
  )
}

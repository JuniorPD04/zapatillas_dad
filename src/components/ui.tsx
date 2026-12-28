import type { ReactNode } from 'react'
import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { execute, friendlyError } from '../lib/supabase'
import { payloadSchema } from '../lib/validation'
import { useAuth } from '../features/auth/Auth'
import type { Payload } from '../types/domain'
export function Field({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {isValidElement<{ id?: string }>(children) ? cloneElement(children, { id }) : children}
    </div>
  )
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={onClose} aria-labelledby="dialog-title">
      <header>
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon-button" aria-label="Cerrar" onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
export function useAction() {
  const cache = useQueryClient()
  const { session } = useAuth()
  const [message, setMessage] = useState('')
  const mutation = useMutation({
    mutationFn: async ({ payload, admin }: { payload: Payload; admin: boolean }) => {
      if (!navigator.onLine) throw new Error('Sin conexión')
      const parsed = payloadSchema.safeParse(payload)
      if (!parsed.success) throw new Error('Revisa los campos del formulario.')
      const serialized = JSON.stringify({ payload: parsed.data, admin })
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(serialized))
      const fingerprint = Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('')
      const storageKey = `almacen-request:${session?.user.id}:${fingerprint}`
      // This remembers only a key for a request already sent online. It stores no
      // inventory or payload and never sends anything automatically on reconnection.
      const key = sessionStorage.getItem(storageKey) ?? crypto.randomUUID()
      sessionStorage.setItem(storageKey, key)
      const result = await execute(parsed.data, key, admin)
      sessionStorage.removeItem(storageKey)
      return result
    },
    onSuccess: async () => {
      setMessage('Operación confirmada.')
      await cache.invalidateQueries({ queryKey: ['business'] })
    },
    onError: (error) => setMessage(friendlyError(error)),
  })
  return {
    ...mutation,
    message,
    run: (payload: Payload, admin = false) => {
      setMessage('')
      return mutation.mutateAsync({ payload, admin })
    },
  }
}
export function ActionMessage({ message }: { message: string }) {
  return message ? (
    <p role="status" className={message === 'Operación confirmada.' ? 'success' : 'error'}>
      {message}
    </p>
  ) : null
}

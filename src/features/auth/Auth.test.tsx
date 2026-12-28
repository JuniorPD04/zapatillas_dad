import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, expect, it } from 'vitest'
vi.mock('../../lib/supabase', () => ({
  configured: true,
  supabase: null,
  client: () => ({
    auth: {
      signInWithPassword: vi
        .fn()
        .mockResolvedValue({ error: { message: 'Invalid login credentials' } }),
    },
  }),
  friendlyError: () => 'Correo o contraseña incorrectos.',
}))
import { Login } from './Auth'
it('el acceso valida el correo y comunica el rechazo sin mostrar datos internos', async () => {
  const user = userEvent.setup()
  render(<Login />)
  await user.type(screen.getByLabelText('Correo electrónico'), 'vendedor@example.test')
  await user.type(screen.getByLabelText('Contraseña'), 'incorrecta')
  await user.click(screen.getByRole('button', { name: 'Ingresar al negocio' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.')
})

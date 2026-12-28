import { createContext, useContext } from 'react'
import type { Snapshot } from '../types/domain'
export const BusinessContext = createContext<Snapshot | null>(null)
export function useBusiness() {
  const data = useContext(BusinessContext)
  if (!data) throw new Error('Datos no disponibles')
  return data
}

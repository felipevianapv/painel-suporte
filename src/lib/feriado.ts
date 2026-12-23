import { useSyncExternalStore } from 'react'
import { FUSO_CUIABA } from './relogio.ts'

// "Hoje é feriado" vale só para o dia e não é salvo: fica na memória,
// junto com a data em que foi ligado. Virou o dia, deixa de valer.
let diaMarcado: string | null = null
const ouvintes = new Set<() => void>()

const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_CUIABA })

export function marcarFeriado(hoje: Date, ehFeriado: boolean): void {
  diaMarcado = ehFeriado ? formatoDia.format(hoje) : null
  ouvintes.forEach((avisar) => avisar())
}

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar)
  return () => ouvintes.delete(avisar)
}

export function useFeriado(hoje: Date): boolean {
  const marcado = useSyncExternalStore(assinar, () => diaMarcado)
  return marcado === formatoDia.format(hoje)
}

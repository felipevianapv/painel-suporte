import { semAcento } from './texto.ts'

/** Deixa o texto no padrão da chamada: MAIÚSCULAS e sem acento. */
export function normalizarChamada(texto: string): string {
  return semAcento(texto).toUpperCase()
}

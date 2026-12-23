import { FUSO_CUIABA } from './relogio.ts'

const formatoDataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_CUIABA,
  dateStyle: 'short',
  timeStyle: 'short',
})

/** Data de um texto ISO. Se não for data, devolve o próprio texto. */
export function dataHora(iso: string): string {
  // Só o dia ("2026-01-31") viraria meia-noite em Londres, um dia antes aqui.
  const soDia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (soDia) return `${soDia[3]}/${soDia[2]}/${soDia[1]}`
  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? iso : formatoDataHora.format(data)
}

export function plural(quantos: number, um: string, varios: string): string {
  return `${quantos} ${quantos === 1 ? um : varios}`
}

/** "a, b ,, c" vira ["a", "b", "c"]. */
export function separarTags(texto: string): string[] {
  return [...new Set(texto.split(',').map((tag) => tag.trim()).filter(Boolean))]
}

/** Um item por linha, sem as linhas em branco. */
export function separarLinhas(texto: string): string[] {
  return texto.split('\n').map((linha) => linha.trim()).filter(Boolean)
}

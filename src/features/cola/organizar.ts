import type { ItemCola } from '../../db/tipos.ts'

// O que aparece na lista da cola. Não muda nada nos dados, só o que se vê.

const MAXIMO_DE_PASSOS = 10
/** Letras somando passos e cuidados: mais ou menos uma página. */
const MAXIMO_DE_LETRAS = 1500

/** Manual grande sai da lista e aparece só na busca ou em "Mostrar manuais". */
export function ehManualGrande({ passos, cuidados }: ItemCola): boolean {
  const letras = passos.reduce((soma, passo) => soma + passo.length, cuidados.length)
  return passos.length > MAXIMO_DE_PASSOS || letras > MAXIMO_DE_LETRAS
}

const CATEGORIAS_A_VISTA = 6

export type Categoria = { nome: string; quantos: number }

/** As maiores categorias primeiro. O resto fica atrás do botão "Outras". */
export function separarCategorias(nomes: readonly string[]): {
  maiores: Categoria[]
  outras: Categoria[]
} {
  const contagem = new Map<string, number>()
  for (const nome of nomes) contagem.set(nome, (contagem.get(nome) ?? 0) + 1)
  const todas = [...contagem]
    .map(([nome, quantos]) => ({ nome, quantos }))
    .sort((a, b) => b.quantos - a.quantos || a.nome.localeCompare(b.nome, 'pt-BR'))
  return { maiores: todas.slice(0, CATEGORIAS_A_VISTA), outras: todas.slice(CATEGORIAS_A_VISTA) }
}

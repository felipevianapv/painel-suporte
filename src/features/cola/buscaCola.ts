import type { ItemCola } from '../../db/tipos.ts'
import { semAcento } from '../../lib/texto.ts'

// Busca da Cola: acha em qualquer campo, mas mostra primeiro quem tem a palavra
// no título ou na tela.

const simples = (texto: string) => semAcento(texto).toLowerCase()

export type ItemPreparado = { item: ItemCola; titulo: string; tela: string; etiquetas: string; tudo: string }

/** Tira os acentos uma vez só, e não a cada letra digitada. */
export function prepararBusca(itens: readonly ItemCola[]): ItemPreparado[] {
  return itens.map((item) => {
    const titulo = simples(item.titulo)
    const tela = simples(item.tela)
    const etiquetas = simples([item.categoria, ...item.tags].join('\n'))
    const resto = simples([item.cuidados, ...item.passos].join('\n'))
    return { item, titulo, tela, etiquetas, tudo: [titulo, tela, etiquetas, resto].join('\n') }
  })
}

/** Quanto menor, mais em cima. */
function lugarNaFila({ titulo, tela, etiquetas }: ItemPreparado, frase: string, palavras: string[]) {
  const nome = `${titulo}\n${tela}`
  if (tela === frase || titulo === frase) return 0
  if (titulo.startsWith(frase)) return 1
  if (palavras.every((palavra) => nome.includes(palavra))) return 2
  if (palavras.some((palavra) => nome.includes(palavra))) return 3
  if (palavras.every((palavra) => etiquetas.includes(palavra))) return 4
  return 5
}

/** Todas as palavras precisam aparecer. Empatados ficam na ordem em que vieram. */
export function buscarPorImportancia(itens: readonly ItemPreparado[], termo: string): ItemCola[] {
  const frase = simples(termo).trim().replace(/\s+/g, ' ')
  const palavras = frase.split(' ').filter(Boolean)
  return itens
    .filter(({ tudo }) => palavras.every((palavra) => tudo.includes(palavra)))
    .map((preparado) => ({ item: preparado.item, lugar: lugarNaFila(preparado, frase, palavras) }))
    .sort((a, b) => a.lugar - b.lugar)
    .map(({ item }) => item)
}

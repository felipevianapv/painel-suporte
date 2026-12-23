import { semAcento } from './texto.ts'

function paraBusca(texto: string): string {
  return semAcento(texto).toLowerCase()
}

/**
 * Filtra uma lista sem ligar para acento nem maiúscula.
 *
 * `textosDe` diz onde procurar em cada item (título, texto, tags...).
 * Com várias palavras, todas precisam aparecer, em qualquer ordem e campo.
 */
export function buscaNormalizada<T>(
  itens: readonly T[],
  termo: string,
  textosDe: (item: T) => readonly string[],
): T[] {
  const palavras = paraBusca(termo).split(/\s+/).filter(Boolean)
  if (palavras.length === 0) return [...itens]

  return itens.filter((item) => {
    const alvo = paraBusca(textosDe(item).join('\n'))
    return palavras.every((palavra) => alvo.includes(palavra))
  })
}

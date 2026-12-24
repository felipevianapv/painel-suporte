// Descobre quais itens de um arquivo já existem aqui. Quem casa fica como está;
// quem não casa é novo.

/** O que aconteceu com cada item que veio no arquivo. */
export type ResumoMescla = {
  novos: number
  /** Já existiam aqui, iguaizinhos. */
  iguais: number
  /** Já existiam aqui com outro texto. Ficou o daqui; estes são os títulos. */
  diferentes: string[]
}

export function resumoZerado(): ResumoMescla {
  return { novos: 0, iguais: 0, diferentes: [] }
}

/** Um jeito de comparar. A função devolve a chave, ou null para não participar. */
export type Passo<T> = {
  meu: (item: T) => string | null
  novo: (item: T) => string | null
}

/**
 * Para cada item do arquivo, a posição do par dele aqui, ou undefined se for
 * novo. Os passos vão do mais certo ao menos certo, e cada item daqui casa uma
 * vez só: assim, repetidos dentro do próprio arquivo não se perdem.
 */
export function parear<T>(
  meus: readonly T[],
  novos: readonly T[],
  passos: readonly Passo<T>[],
): (number | undefined)[] {
  const pares: (number | undefined)[] = novos.map(() => undefined)
  const usados = new Set<number>()

  for (const passo of passos) {
    const livres = new Map<string, number[]>()
    meus.forEach((item, posicao) => {
      const chave = usados.has(posicao) ? null : passo.meu(item)
      if (chave !== null) livres.set(chave, [...(livres.get(chave) ?? []), posicao])
    })
    novos.forEach((item, i) => {
      if (pares[i] !== undefined) return
      const chave = passo.novo(item)
      const posicao = chave === null ? undefined : livres.get(chave)?.shift()
      if (posicao === undefined) return
      pares[i] = posicao
      usados.add(posicao)
    })
  }
  return pares
}

/** Dois passos para a mesma chave: antes os idênticos, depois só pela chave. */
export function porChave<T>(
  { meu, novo }: Passo<T>,
  conteudoDe: (item: T) => string,
): Passo<T>[] {
  const comConteudo = (chaveDe: Passo<T>['meu']) => (item: T) => {
    const chave = chaveDe(item)
    return chave === null ? null : `${chave}\n${conteudoDe(item)}`
  }
  return [
    { meu: comConteudo(meu), novo: comConteudo(novo) },
    { meu, novo },
  ]
}

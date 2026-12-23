// A busca global precisa apontar para uma linha da Referência rápida, que não
// tem id. O endereço leva a tabela e o que buscar: "ref:telas:202".

const TABELAS = ['telas', 'funcoes', 'pdv', 'glossario'] as const
export type TabelaReferencia = (typeof TABELAS)[number]

export function linkDeReferencia(tabela: TabelaReferencia, busca: string): string {
  return `ref:${tabela}:${busca}`
}

export function lerLinkDeReferencia(
  item: string | null,
): { tabela: TabelaReferencia; busca: string } | null {
  const partes = /^ref:(\w+):(.*)$/s.exec(item ?? '')
  const tabela = TABELAS.find((nome) => nome === partes?.[1])
  return partes && tabela ? { tabela, busca: partes[2] } : null
}

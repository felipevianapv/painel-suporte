import { useSyncExternalStore } from 'react'

// Formato das partes do conteudo-privado.json usadas até agora.
// Os nomes com "_" são iguais aos do arquivo.

/** Horários de um dia, em pares [início, fim]: [["08:00", "12:00"], ...] */
export type Horarios = [inicio: string, fim: string][]

export type ConteudoPlantao = {
  expediente: { seg_sex: Horarios; sab: Horarios }
  plantao: { seg_sex: Horarios; sab: Horarios; dom_feriado: Horarios }
  observacao_horario_hetosoft: string
  regras: string[]
}

export type NoMotivo = string | { nome: string; filhos: NoMotivo[] }

export type CamposPadrao = {
  status: string
  tipo_chamada: string
  tipo_atendimento: string
  processo: string
}

export type ExemploChamada = {
  descricao: string
  solucao: string
  motivo: string
}

export type ConteudoChamada = {
  campos_padrao: CamposPadrao
  regras: string[]
  arvore_motivo: NoMotivo[]
  atalhos_motivo: { situacao: string; motivo: string }[]
  exemplos: ExemploChamada[]
}

export type Conteudo = {
  chamada: ConteudoChamada | null
  plantao: ConteudoPlantao | null
}

// O app começa vazio. Quem preenche é src/db/estado.ts, com o que estiver
// guardado no navegador.
let atual: Conteudo = { chamada: null, plantao: null }
const ouvintes = new Set<() => void>()

export function definirConteudo(novo: Conteudo): void {
  atual = novo
  ouvintes.forEach((avisar) => avisar())
}

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar)
  return () => ouvintes.delete(avisar)
}

export function useConteudo(): Conteudo {
  return useSyncExternalStore(assinar, () => atual)
}

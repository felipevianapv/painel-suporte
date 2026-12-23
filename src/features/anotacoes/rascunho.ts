import type { Anotacao } from '../../db/tipos.ts'

/** O que se digita no editor. As tags ficam como texto até salvar. */
export type Campos = { titulo: string; texto: string; tags: string; fixada: boolean }

export function camposDe({ titulo, texto, tags, fixada }: Anotacao): Campos {
  return { titulo, texto, tags: tags.join(', '), fixada }
}

/** Sem título, usa o começo da primeira linha. */
export function tituloDe({ titulo, texto }: Pick<Campos, 'titulo' | 'texto'>): string {
  const primeiraLinha = texto.trim().split('\n')[0].slice(0, 60)
  return titulo.trim() || primeiraLinha || 'Sem título'
}

export type Rascunho = { anotacao: Anotacao; jaExiste: boolean; campos: Campos }

// Texto que ficou esperando a resposta do aviso de dado de cliente quando a
// pessoa trocou de aba. Fica só na memória: ainda não foi autorizado a salvar.
let rascunho: Rascunho | null = null

export function guardarRascunho(novo: Rascunho | null): void {
  rascunho = novo
}

export function lerRascunho(): Rascunho | null {
  return rascunho
}

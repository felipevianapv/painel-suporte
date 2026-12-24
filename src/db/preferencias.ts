import { useSyncExternalStore } from 'react'
import { lerPreferenciasDe, SEM_PREFERENCIAS } from '../lib/preferencias.ts'
import type { Grupo, Preferencias } from './tipos.ts'

// Favoritos, grupos e recentes da Cola. Ficam no localStorage, uma gaveta
// pequena do navegador, separada do banco: mexer aqui não toca em nenhum item.

const CHAVE_PREFERENCIAS = 'painel-suporte:cola'
const CHAVE_RECENTES = 'painel-suporte:cola-recentes'
const MAXIMO_DE_RECENTES = 20

export type PreferenciasNaTela = Preferencias & {
  /** O navegador não deixou gravar: vale só até fechar o painel. */
  falhou: boolean
}

function lerChave(chave: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? 'null') as unknown
  } catch {
    return null
  }
}

function gravarChave(chave: string, valor: unknown): boolean {
  try {
    localStorage.setItem(chave, JSON.stringify(valor))
    return true
  } catch {
    return false
  }
}

const lerGuardadas = () => lerPreferenciasDe(lerChave(CHAVE_PREFERENCIAS)) ?? SEM_PREFERENCIAS

let atual: PreferenciasNaTela = { ...lerGuardadas(), falhou: false }
const ouvintes = new Set<() => void>()

function publicar(novas: PreferenciasNaTela) {
  atual = novas
  ouvintes.forEach((avisar) => avisar())
}

// Outra aba do painel mudou os favoritos ou os grupos.
window.addEventListener('storage', ({ key }) => {
  if (key === CHAVE_PREFERENCIAS || key === null) publicar({ ...lerGuardadas(), falhou: false })
})

export function preferenciasFalharam(): boolean {
  return atual.falhou
}

export function lerPreferencias(): Preferencias {
  const { favoritos, grupos } = atual
  return { favoritos, grupos }
}

/** Devolve false se o navegador não deixou gravar. */
export function guardarPreferencias({ favoritos, grupos }: Preferencias): boolean {
  const gravou = gravarChave(CHAVE_PREFERENCIAS, { favoritos, grupos })
  publicar({ favoritos, grupos, falhou: !gravou })
  return gravou
}

export function alternarFavorito(id: string): void {
  const { favoritos, grupos } = lerPreferencias()
  guardarPreferencias({
    favoritos: favoritos.includes(id) ? favoritos.filter((f) => f !== id) : [...favoritos, id],
    grupos,
  })
}

/** null = volta para o palpite do painel. */
export function escolherGrupo(categoria: string, grupo: Grupo | null): void {
  const { favoritos, grupos } = lerPreferencias()
  const outros = Object.fromEntries(Object.entries(grupos).filter(([nome]) => nome !== categoria))
  guardarPreferencias({ favoritos, grupos: grupo ? { ...outros, [categoria]: grupo } : outros })
}

/** Do mais novo para o mais antigo. Só vale neste navegador e não vai no backup. */
export function lerRecentes(): string[] {
  const guardados = lerChave(CHAVE_RECENTES)
  return Array.isArray(guardados) ? guardados.filter((id): id is string => typeof id === 'string') : []
}

export function registrarRecente(id: string): void {
  const outros = lerRecentes().filter((recente) => recente !== id)
  gravarChave(CHAVE_RECENTES, [id, ...outros].slice(0, MAXIMO_DE_RECENTES))
}

/** O item foi excluído: sai dos favoritos e dos recentes. */
export function esquecerItem(id: string): void {
  if (atual.favoritos.includes(id)) alternarFavorito(id)
  const recentes = lerRecentes()
  if (recentes.includes(id)) gravarChave(CHAVE_RECENTES, recentes.filter((r) => r !== id))
}

export function apagarPreferencias(): void {
  guardarPreferencias(SEM_PREFERENCIAS)
  gravarChave(CHAVE_RECENTES, [])
}

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar)
  return () => ouvintes.delete(avisar)
}

export function usePreferencias(): PreferenciasNaTela {
  return useSyncExternalStore(assinar, () => atual)
}

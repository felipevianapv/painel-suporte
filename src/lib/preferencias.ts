import type { Grupo, Preferencias } from '../db/tipos.ts'
import type { ResumoMescla } from './parear.ts'

// Favoritos e grupos da Cola. Ficam separados dos itens: aqui só entram ids e
// nomes de categoria, e nenhum item é alterado.

const GRUPOS: readonly Grupo[] = ['atendimento', 'rotinas', 'estudar', 'sem']

export const SEM_PREFERENCIAS: Preferencias = { favoritos: [], grupos: {} }

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

/** Lê o que veio de fora (arquivo ou navegador). null = não está no formato. */
export function lerPreferenciasDe(valor: unknown): Preferencias | null {
  if (!ehObjeto(valor) || !Array.isArray(valor.favoritos) || !ehObjeto(valor.grupos)) return null
  const ids = valor.favoritos.filter((id: unknown): id is string => typeof id === 'string' && id !== '')
  const grupos = Object.entries(valor.grupos).flatMap(([categoria, nome]) => {
    const grupo = GRUPOS.find((conhecido) => conhecido === nome)
    return grupo ? [[categoria, grupo] as const] : []
  })
  return { favoritos: [...new Set(ids)], grupos: Object.fromEntries(grupos) }
}

/** Tira os favoritos de itens que não existem mais. */
export function soExistentes(preferencias: Preferencias, idsDaCola: ReadonlySet<string>): Preferencias {
  return { ...preferencias, favoritos: preferencias.favoritos.filter((id) => idsDaCola.has(id)) }
}

/** Junta os favoritos. Nos grupos, vale a escolha que já existe aqui. */
export function mesclarPreferencias(
  daqui: Preferencias | null,
  doArquivo: Preferencias | null,
  resumo: { favoritos: ResumoMescla; grupos: ResumoMescla },
): Preferencias | null {
  if (!doArquivo) return daqui
  const { favoritos, grupos } = daqui ?? SEM_PREFERENCIAS

  // Dois ids do arquivo podem virar o mesmo item daqui: conta uma vez só.
  const doOutro = [...new Set(doArquivo.favoritos)]
  const novos = doOutro.filter((id) => !favoritos.includes(id))
  resumo.favoritos.novos = novos.length
  resumo.favoritos.iguais = doOutro.length - novos.length

  const gruposNovos = Object.entries(doArquivo.grupos).filter(([categoria, grupo]) => {
    if (!Object.hasOwn(grupos, categoria)) {
      resumo.grupos.novos++
      return true
    }
    if (grupos[categoria] === grupo) resumo.grupos.iguais++
    else resumo.grupos.diferentes.push(categoria)
    return false
  })
  return {
    favoritos: [...favoritos, ...novos],
    grupos: { ...grupos, ...Object.fromEntries(gruposNovos) },
  }
}

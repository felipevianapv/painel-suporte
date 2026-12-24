import type { Grupo, ItemCola, Preferencias } from '../../db/tipos.ts'
import { normalizarTitulo } from '../../lib/texto.ts'
import { ehManualGrande } from './organizar.ts'

// Põe cada item da Cola em um grupo grande, sem mudar o item. O código só tem
// palavras comuns, como palpite. O que você corrige em "Organizar grupos" fica
// no navegador e no backup, nunca aqui.

export const GRUPOS: readonly Grupo[] = ['atendimento', 'rotinas', 'estudar', 'sem']

export const NOME_DO_GRUPO: Record<Grupo, string> = {
  atendimento: 'Atendimento',
  rotinas: 'Rotinas',
  estudar: 'Estudar',
  sem: 'Sem grupo',
}

/** Começos de palavra, sem acento. Vale o primeiro grupo que combinar. */
const PALPITES: readonly [Grupo, readonly string[]][] = [
  ['estudar', ['manua', 'guia', 'conhecimento', 'estud', 'treinamento', 'curso', 'apostila']],
  ['rotinas', ['backup', 'atualiza', 'instala', 'plantao', 'plantoes', 'chamad', 'rotina']],
  [
    'atendimento',
    [
      'atendimento',
      'venda',
      'pdv',
      'caixa',
      'fisca',
      'nota',
      'financeir',
      'estoque',
      'produto',
      'acesso',
      'usuario',
      'relatorio',
    ],
  ],
]

const SEM_CATEGORIA = 'Sem categoria'
export const categoriaDe = (item: ItemCola): string => item.categoria || SEM_CATEGORIA

export function palpiteDe(categoria: string): Grupo {
  const palavras = normalizarTitulo(categoria).split(/[^a-z0-9]+/)
  const achado = PALPITES.find(([, comecos]) =>
    palavras.some((palavra) => comecos.some((comeco) => palavra.startsWith(comeco))),
  )
  return achado?.[0] ?? 'sem'
}

/** A minha escolha ou, sem ela, o palpite. */
export function grupoDaCategoria(categoria: string, escolhas: Preferencias['grupos']): Grupo {
  return Object.hasOwn(escolhas, categoria) ? escolhas[categoria] : palpiteDe(categoria)
}

/** Manual grande é sempre para estudar, qualquer que seja a categoria. */
export function grupoDoItem(item: ItemCola, escolhas: Preferencias['grupos']): Grupo {
  return ehManualGrande(item) ? 'estudar' : grupoDaCategoria(categoriaDe(item), escolhas)
}

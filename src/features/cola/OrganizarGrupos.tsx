import { useId, useState } from 'react'
import { escolherGrupo, usePreferencias } from '../../db/preferencias.ts'
import type { ItemCola } from '../../db/tipos.ts'
import { plural } from '../../lib/formato.ts'
import { categoriaDe, grupoDaCategoria, GRUPOS, NOME_DO_GRUPO, palpiteDe } from './grupos.ts'

const PALPITE = 'palpite'

type Props = { itens: readonly ItemCola[]; aoFechar: () => void }

/** Diz em qual grupo cada categoria minha aparece. Não muda os itens. */
export function OrganizarGrupos({ itens, aoFechar }: Props) {
  const { grupos, falhou } = usePreferencias()
  const id = useId()

  const contagem = new Map<string, number>()
  for (const item of itens) {
    const nome = categoriaDe(item)
    contagem.set(nome, (contagem.get(nome) ?? 0) + 1)
  }
  // Sem grupo primeiro, depois as maiores. A ordem fica parada enquanto a lista
  // está aberta, para a linha não fugir depois de escolher.
  const [ordem] = useState(() => {
    const semGrupo = (nome: string) => Number(grupoDaCategoria(nome, grupos) === 'sem')
    return [...contagem]
      .sort(([a, x], [b, y]) => semGrupo(b) - semGrupo(a) || y - x || a.localeCompare(b, 'pt-BR'))
      .map(([nome]) => nome)
  })
  const categorias = [...ordem, ...[...contagem.keys()].filter((nome) => !ordem.includes(nome))]

  return (
    <section id="organizar-grupos" className="cartao" aria-labelledby={`${id}-titulo`} tabIndex={-1}>
      <h2 id={`${id}-titulo`}>Organizar grupos</h2>
      <p>
        Escolha onde cada categoria aparece. Isso não muda os itens, vale na hora e fica só neste
        navegador e no seu backup. Manuais grandes ficam sempre em Estudar.
      </p>
      {falhou && (
        <p className="aviso aviso--erro" role="alert">
          O navegador não deixou guardar. A mudança vale só até você fechar o painel.
        </p>
      )}
      <ul className="organizar">
        {categorias.map((nome, i) => (
          <li key={nome}>
            <label htmlFor={`${id}-${i}`}>
              {nome} <span className="apagado">{plural(contagem.get(nome) ?? 0, 'item', 'itens')}</span>
            </label>
            <select
              id={`${id}-${i}`}
              value={Object.hasOwn(grupos, nome) ? grupos[nome] : PALPITE}
              onChange={(e) =>
                escolherGrupo(nome, GRUPOS.find((grupo) => grupo === e.target.value) ?? null)
              }
            >
              <option value={PALPITE}>Palpite do painel: {NOME_DO_GRUPO[palpiteDe(nome)]}</option>
              {GRUPOS.map((grupo) => (
                <option key={grupo} value={grupo}>
                  {NOME_DO_GRUPO[grupo]}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <button type="button" className="botao botao--principal botao--curto" onClick={aoFechar}>
        Pronto
      </button>
    </section>
  )
}

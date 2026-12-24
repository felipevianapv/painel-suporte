import { useState } from 'react'
import { Chips } from '../../components/Campos.tsx'
import type { Grupo, ItemCola } from '../../db/tipos.ts'
import { ListaCola } from './CartaoCola.tsx'
import { categoriaDe, NOME_DO_GRUPO } from './grupos.ts'
import { type Categoria, separarCategorias } from './organizar.ts'

const TODAS = ''
/** Com um caractere que ninguém digita, para não bater com uma categoria sua. */
const OUTRAS = '\u0000outras'
const emChip = ({ nome, quantos }: Categoria) => ({ valor: nome, rotulo: nome, quantos })

type Props = { grupo: Grupo; itens: readonly ItemCola[]; aoEditar: (id: string) => void }

/** Um grupo aberto: as categorias dele e, embaixo, os itens. */
export function GrupoCola({ grupo, itens, aoEditar }: Props) {
  const [categoria, setCategoria] = useState(TODAS)
  const { maiores, outras } = separarCategorias(itens.map(categoriaDe))
  const nomesDasOutras = outras.map(({ nome }) => nome)

  // Se a última da categoria saiu do grupo, o filtro volta para "Todas".
  const existe =
    categoria === OUTRAS
      ? outras.length > 0
      : [...maiores, ...outras].some(({ nome }) => nome === categoria)
  const filtro = existe ? categoria : TODAS
  const nasOutras = filtro === OUTRAS || nomesDasOutras.includes(filtro)

  const visiveis = itens.filter((item) => {
    if (filtro === TODAS) return true
    const nome = categoriaDe(item)
    return filtro === OUTRAS ? nomesDasOutras.includes(nome) : nome === filtro
  })

  return (
    <section className="secao-cola" aria-labelledby="cola-grupo">
      <h2 id="cola-grupo">{NOME_DO_GRUPO[grupo]}</h2>
      {grupo === 'sem' && (
        <p className="apagado">
          {itens.length > 0
            ? 'O painel não soube onde pôr estes itens. Escolha o grupo da categoria deles em Organizar grupos.'
            : 'Tudo organizado: nenhum item está sem grupo.'}
        </p>
      )}
      {grupo !== 'sem' && itens.length === 0 && <p className="apagado">Nenhum item neste grupo.</p>}
      {maiores.length > 1 && (
        <Chips
          rotulo="Categoria"
          opcoes={[
            { valor: TODAS, rotulo: 'Todas', quantos: itens.length },
            ...maiores.map(emChip),
            ...(outras.length > 0
              ? [
                  {
                    valor: OUTRAS,
                    rotulo: 'Outras',
                    quantos: outras.reduce((soma, { quantos }) => soma + quantos, 0),
                  },
                ]
              : []),
          ]}
          atual={nasOutras ? OUTRAS : filtro}
          aoMudar={setCategoria}
        />
      )}
      {nasOutras && (
        <div className="chips-grupo">
          <span className="apagado">Outras categorias</span>
          <Chips
            rotulo="Outras categorias"
            opcoes={outras.map(emChip)}
            atual={filtro}
            // Clicar de novo na escolhida volta para todas as outras.
            aoMudar={(nome) => setCategoria(nome === filtro ? OUTRAS : nome)}
          />
        </div>
      )}
      <ListaCola itens={visiveis} aoEditar={aoEditar} />
    </section>
  )
}

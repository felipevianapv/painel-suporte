import { useState } from 'react'
import { lerPreferencias, lerRecentes, usePreferencias } from '../../db/preferencias.ts'
import type { ItemCola } from '../../db/tipos.ts'
import { CartaoCola, ListaCola } from './CartaoCola.tsx'

const RECENTES_NA_TELA = 10

type Props = {
  itens: readonly ItemCola[]
  /** Item que a busca do Início mandou abrir. */
  aberto: ItemCola | undefined
  aoEditar: (id: string) => void
}

/** Primeira tela da Cola: só o que eu marquei e o que usei há pouco. */
export function InicioCola({ itens, aberto, aoEditar }: Props) {
  // As duas listas ficam paradas enquanto esta tela está aberta. Se mudassem a
  // cada clique, o cartão pularia de lugar debaixo do mouse.
  const [aoAbrir] = useState(() => ({
    favoritos: lerPreferencias().favoritos,
    recentes: lerRecentes(),
  }))
  const { favoritos } = usePreferencias()

  const porId = new Map(itens.map((item) => [item.id, item]))
  const naTela = itens.filter(({ id }) => aoAbrir.favoritos.includes(id) && id !== aberto?.id)
  const recentes = aoAbrir.recentes
    .filter((id) => !aoAbrir.favoritos.includes(id) && id !== aberto?.id)
    .flatMap((id) => porId.get(id) ?? [])
    .slice(0, RECENTES_NA_TELA)
  const marcouAgora = favoritos.some((id) => porId.has(id) && !aoAbrir.favoritos.includes(id))

  return (
    <>
      {aberto && (
        <section className="secao-cola" aria-labelledby="cola-aberto">
          <h2 id="cola-aberto">Item que você procurou</h2>
          <CartaoCola key={aberto.id} item={aberto} aoEditar={aoEditar} destacado comGrupo />
        </section>
      )}

      <section className="secao-cola" aria-labelledby="cola-favoritos">
        <h2 id="cola-favoritos">Favoritos</h2>
        {naTela.length > 0 ? (
          <ListaCola itens={naTela} aoEditar={aoEditar} />
        ) : (
          <p className="apagado">
            Clique na estrela de um item para ele ficar sempre aqui. Use a busca ou um dos grupos
            acima para achar os que você mais usa.
          </p>
        )}
        <p className="apagado" role="status">
          {marcouAgora && 'Marcado. Ele entra nesta lista na próxima vez que você abrir esta tela.'}
        </p>
      </section>

      <section className="secao-cola" aria-labelledby="cola-recentes">
        <h2 id="cola-recentes">Recentes</h2>
        {recentes.length > 0 ? (
          <ListaCola itens={recentes} aoEditar={aoEditar} />
        ) : (
          <p className="apagado">Os itens que você abrir ou copiar aparecem aqui.</p>
        )}
      </section>
    </>
  )
}

import { useState } from 'react'
import { AvisoFiscal } from '../../components/AvisoFiscal.tsx'
import { BotaoCopiar } from '../../components/BotaoCopiar.tsx'
import { CampoBusca, Chips, Marcar } from '../../components/Campos.tsx'
import { AcoesItem, CartaoItem, Selo } from '../../components/CartaoItem.tsx'
import { NadaEncontrado, TelaVazia } from '../../components/TelaVazia.tsx'
import { FotosDoItem } from '../../components/fotos/FotosDoItem.tsx'
import { SeloFotos } from '../../components/fotos/SeloFotos.tsx'
import { excluirItem, useEstadoBanco } from '../../db/estado.ts'
import type { ItemCola } from '../../db/tipos.ts'
import { buscaNormalizada } from '../../lib/buscaNormalizada.ts'
import { plural } from '../../lib/formato.ts'
import { FormularioCola } from './FormularioCola.tsx'
import { ReferenciaRapida } from './ReferenciaRapida.tsx'

const TODAS = ''
const SEM_CATEGORIA = 'Sem categoria'
const categoriaDe = (item: ItemCola) => item.categoria || SEM_CATEGORIA

export function AbaCola({ itemAberto }: { itemAberto: string | null }) {
  const { listas } = useEstadoBanco()
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState(TODAS)
  const [soFiscais, setSoFiscais] = useState(false)
  /** 'novo', o id de quem está sendo editado, ou null. */
  const [editando, setEditando] = useState<string | null>(null)

  const itens = listas.cola
  const categorias = [...new Set(itens.map(categoriaDe))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  // Se a última da categoria foi excluída, o filtro volta para "Todas".
  const filtro = categorias.includes(categoria) ? categoria : TODAS

  const visiveis = buscaNormalizada(
    itens.filter(
      (item) => (filtro === TODAS || categoriaDe(item) === filtro) && (!soFiscais || item.fiscal),
    ),
    busca,
    (item) => [item.titulo, item.tela, item.categoria, item.cuidados, ...item.passos, ...item.tags],
  )

  return (
    <div className="pilha">
      <ReferenciaRapida abrirEm={itemAberto} />

      <section className="cartao" aria-label="Filtros da cola">
        <CampoBusca rotulo="Buscar na cola" valor={busca} aoMudar={setBusca} />
        {categorias.length > 1 && (
          <Chips
            rotulo="Categoria"
            opcoes={[
              { valor: TODAS, rotulo: 'Todas', quantos: itens.length },
              ...categorias.map((nome) => ({
                valor: nome,
                rotulo: nome,
                quantos: itens.filter((item) => categoriaDe(item) === nome).length,
              })),
            ]}
            atual={filtro}
            aoMudar={setCategoria}
          />
        )}
        <div className="linha linha--espalhada">
          <Marcar rotulo="Só fiscais" marcado={soFiscais} aoMudar={setSoFiscais} />
          <span className="apagado" role="status">
            {plural(visiveis.length, 'item', 'itens')}
          </span>
          <button
            type="button"
            className="botao botao--principal"
            disabled={editando === 'novo'}
            onClick={() => setEditando('novo')}
          >
            Novo item
          </button>
        </div>
      </section>

      {editando === 'novo' && (
        <FormularioCola categorias={categorias} aoFechar={() => setEditando(null)} />
      )}

      <h2 className="so-leitor">Itens da cola</h2>
      {itens.length === 0 && <TelaVazia />}
      {itens.length > 0 && visiveis.length === 0 && <NadaEncontrado />}

      {visiveis.map((item) =>
        editando === item.id ? (
          <FormularioCola
            key={item.id}
            item={item}
            categorias={categorias}
            aoFechar={() => setEditando(null)}
          />
        ) : (
          <CartaoCola
            key={item.id}
            item={item}
            destacado={item.id === itemAberto}
            aoEditar={() => setEditando(item.id)}
          />
        ),
      )}
    </div>
  )
}

type CartaoColaProps = { item: ItemCola; destacado: boolean; aoEditar: () => void }

function CartaoCola({ item, destacado, aoEditar }: CartaoColaProps) {
  const passosEmTexto = item.passos.map((passo, i) => `${i + 1}. ${passo}`).join('\n')

  return (
    <CartaoItem
      id={item.id}
      titulo={item.titulo}
      destacado={destacado}
      selos={
        <>
          {item.tela && <Selo tipo="dourado">{item.tela}</Selo>}
          {item.fiscal && <Selo tipo="fiscal">FISCAL</Selo>}
          <SeloFotos donoId={item.id} />
          {item.tags.map((tag) => (
            <Selo key={tag}>{tag}</Selo>
          ))}
        </>
      }
    >
      {item.fiscal && <AvisoFiscal />}
      {item.passos.length > 0 && (
        <div className="saida">
          <div className="saida__topo">
            <h4>Passos</h4>
            <BotaoCopiar texto={passosEmTexto} oQue="passos" />
          </div>
          <ol className="lista">
            {item.passos.map((passo, i) => (
              <li key={i} className="texto">
                {passo}
              </li>
            ))}
          </ol>
        </div>
      )}
      {item.cuidados && (
        <div className="aviso">
          <h4>Cuidados</h4>
          <p className="texto">{item.cuidados}</p>
        </div>
      )}
      <FotosDoItem donoTipo="cola" donoId={item.id} />
      <p className="apagado">
        Origem: {item.origem}. Categoria: {categoriaDe(item)}.
      </p>
      <AcoesItem
        oQue={item.titulo}
        aoEditar={aoEditar}
        aoExcluir={() => excluirItem('cola', item.id)}
      />
    </CartaoItem>
  )
}

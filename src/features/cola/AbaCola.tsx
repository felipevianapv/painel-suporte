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
import { type Categoria, ehManualGrande, separarCategorias } from './organizar.ts'
import { ReferenciaRapida } from './ReferenciaRapida.tsx'

const TODAS = ''
/** Com um caractere que ninguém digita, para não bater com uma categoria sua. */
const OUTRAS = '\u0000outras'
const SEM_CATEGORIA = 'Sem categoria'
const categoriaDe = (item: ItemCola) => item.categoria || SEM_CATEGORIA
const emChip = ({ nome, quantos }: Categoria) => ({ valor: nome, rotulo: nome, quantos })

export function AbaCola({ itemAberto }: { itemAberto: string | null }) {
  const { listas } = useEstadoBanco()
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState(TODAS)
  const [soFiscais, setSoFiscais] = useState(false)
  const [comManuais, setComManuais] = useState(false)
  /** 'novo', o id de quem está sendo editado, ou null. */
  const [editando, setEditando] = useState<string | null>(null)

  const itens = listas.cola
  const { maiores, outras } = separarCategorias(itens.map(categoriaDe))
  const nomesDasOutras = outras.map(({ nome }) => nome)
  const categorias = [...maiores.map(({ nome }) => nome), ...nomesDasOutras].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  )
  // Se a última da categoria foi excluída, o filtro volta para "Todas".
  const existe = categoria === OUTRAS ? outras.length > 0 : categorias.includes(categoria)
  const filtro = existe ? categoria : TODAS
  const nasOutras = filtro === OUTRAS || nomesDasOutras.includes(filtro)

  function passaNoFiltro(item: ItemCola): boolean {
    if (soFiscais && !item.fiscal) return false
    if (filtro === TODAS) return true
    const nome = categoriaDe(item)
    return filtro === OUTRAS ? nomesDasOutras.includes(nome) : nome === filtro
  }

  const achados = buscaNormalizada(itens.filter(passaNoFiltro), busca, (item) => [
    item.titulo,
    item.tela,
    item.categoria,
    item.cuidados,
    ...item.passos,
    ...item.tags,
  ])
  const buscando = busca.trim() !== ''
  // O manual aberto pela busca do Início, ou em edição, fica na tela mesmo sem
  // busca aqui. Senão, limpar a busca jogaria fora o que está sendo digitado.
  const visiveis = achados.filter(
    (item) =>
      comManuais ||
      buscando ||
      !ehManualGrande(item) ||
      item.id === itemAberto ||
      item.id === editando,
  )
  const escondidos = achados.length - visiveis.length
  const temManuais = itens.some(ehManualGrande)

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
        <div className="linha linha--espalhada">
          <Marcar rotulo="Só fiscais" marcado={soFiscais} aoMudar={setSoFiscais} />
          <span className="apagado" role="status">
            {plural(visiveis.length, 'item', 'itens')}
            {escondidos > 0 && ` e ${plural(escondidos, 'manual escondido', 'manuais escondidos')}`}
          </span>
          {temManuais && (
            <button
              type="button"
              className="botao"
              aria-pressed={comManuais}
              onClick={() => setComManuais(!comManuais)}
            >
              Mostrar manuais
            </button>
          )}
          <button
            type="button"
            className="botao botao--principal"
            disabled={editando === 'novo'}
            onClick={() => setEditando('novo')}
          >
            Novo item
          </button>
        </div>
        {temManuais && !comManuais && (
          <p className="apagado">
            Os manuais grandes ficam fora da lista. Eles aparecem quando você busca ou clica em
            Mostrar manuais.
          </p>
        )}
      </section>

      {editando === 'novo' && (
        <FormularioCola categorias={categorias} aoFechar={() => setEditando(null)} />
      )}

      <h2 className="so-leitor">Itens da cola</h2>
      {itens.length === 0 && <TelaVazia />}
      {itens.length > 0 && achados.length === 0 && <NadaEncontrado />}
      {visiveis.length === 0 && escondidos > 0 && (
        <p className="cartao vazio">Aqui só há manuais grandes. Clique em Mostrar manuais para ver.</p>
      )}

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
          {item.tela && <Selo tipo="destaque">{item.tela}</Selo>}
          {item.fiscal && <Selo tipo="fiscal">FISCAL</Selo>}
          {ehManualGrande(item) && <Selo>Manual grande</Selo>}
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

import { useDeferredValue, useMemo, useState } from 'react'
import { CampoBusca, Chips, Marcar } from '../../components/Campos.tsx'
import { NadaEncontrado, TelaVazia } from '../../components/TelaVazia.tsx'
import { useEstadoBanco } from '../../db/estado.ts'
import { usePreferencias } from '../../db/preferencias.ts'
import type { Grupo } from '../../db/tipos.ts'
import { devolverFoco } from '../../lib/foco.ts'
import { plural } from '../../lib/formato.ts'
import { buscarPorImportancia, prepararBusca } from './buscaCola.ts'
import { ListaCola } from './CartaoCola.tsx'
import { FormularioCola } from './FormularioCola.tsx'
import { GrupoCola } from './GrupoCola.tsx'
import { categoriaDe, grupoDoItem, GRUPOS, NOME_DO_GRUPO } from './grupos.ts'
import { InicioCola } from './InicioCola.tsx'
import { OrganizarGrupos } from './OrganizarGrupos.tsx'
import { ReferenciaRapida } from './ReferenciaRapida.tsx'

type Vista = 'inicio' | Grupo | 'todos'

export function AbaCola({ itemAberto }: { itemAberto: string | null }) {
  const banco = useEstadoBanco()
  const itens = banco.listas.cola
  const { grupos } = usePreferencias()
  const [vista, setVista] = useState<Vista>('inicio')
  const [busca, setBusca] = useState('')
  const [soFiscais, setSoFiscais] = useState(false)
  const [organizando, setOrganizando] = useState(false)
  /** 'novo', o id de quem está sendo editado, ou null. */
  const [editando, setEditando] = useState<string | null>(null)

  // O endereço mandou abrir outro item: volta para a tela que mostra ele.
  const [itemVisto, setItemVisto] = useState(itemAberto)
  if (itemVisto !== itemAberto) {
    setItemVisto(itemAberto)
    setVista('inicio')
    setBusca('')
  }

  // Digitar não espera a lista: ela se atualiza logo em seguida.
  const termo = useDeferredValue(busca).trim()
  const buscando = termo !== ''
  const preparados = useMemo(() => prepararBusca(itens), [itens])
  const doFiltro = soFiscais ? itens.filter((item) => item.fiscal) : itens
  const achados = buscando
    ? buscarPorImportancia(preparados, termo).filter((item) => !soFiscais || item.fiscal)
    : []
  const doGrupo = (grupo: Grupo) => doFiltro.filter((item) => grupoDoItem(item, grupos) === grupo)

  const total = plural(itens.length, 'item', 'itens')
  function situacao(): string {
    if (banco.situacao === 'abrindo') return 'Abrindo a Cola...'
    if (buscando) return `${plural(achados.length, 'item achado', 'itens achados')} em toda a Cola`
    if (vista === 'inicio') return `${total} na Cola`
    const quantos = vista === 'todos' ? doFiltro.length : doGrupo(vista).length
    return quantos === itens.length ? total : `${quantos} de ${total}`
  }

  const categorias = [...new Set(itens.map(categoriaDe))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const emEdicao = itens.find((item) => item.id === editando)
  const fecharFormulario = () => setEditando(null)

  return (
    <div className="pilha">
      <section className="cartao" aria-label="Buscar e filtrar a cola">
        <div className="busca-grande">
          <CampoBusca
            rotulo="Buscar em toda a Cola: título, tela, tags e passos"
            valor={busca}
            aoMudar={setBusca}
          />
        </div>
        {itens.length > 0 && (
          <Chips<Vista>
            rotulo="O que mostrar"
            opcoes={[
              { valor: 'inicio', rotulo: 'Favoritos e recentes' },
              ...GRUPOS.map((grupo) => ({
                valor: grupo,
                rotulo: NOME_DO_GRUPO[grupo],
                quantos: doGrupo(grupo).length,
              })),
              { valor: 'todos', rotulo: 'Ver todos', quantos: doFiltro.length },
            ]}
            atual={buscando ? null : vista}
            aoMudar={(nova) => {
              setVista(nova)
              setBusca('')
            }}
          />
        )}
        <div className="linha linha--espalhada">
          <span className="apagado" role="status">
            {situacao()}
          </span>
          <Marcar rotulo="Só fiscais" marcado={soFiscais} aoMudar={setSoFiscais} />
          {itens.length > 0 && (
            <button
              id="abrir-organizar"
              type="button"
              className="botao"
              aria-expanded={organizando}
              onClick={() => {
                setOrganizando(!organizando)
                if (!organizando) devolverFoco(['organizar-grupos'])
              }}
            >
              Organizar grupos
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
      </section>

      {organizando && (
        <OrganizarGrupos
          itens={itens}
          aoFechar={() => {
            setOrganizando(false)
            devolverFoco(['abrir-organizar'])
          }}
        />
      )}

      {/* O formulário fica sempre neste lugar. Assim, buscar ou trocar de grupo
          no meio da edição não joga fora o que foi digitado. */}
      {editando === 'novo' && (
        <FormularioCola categorias={categorias} aoFechar={fecharFormulario} />
      )}
      {emEdicao && (
        <FormularioCola
          key={emEdicao.id}
          item={emEdicao}
          categorias={categorias}
          aoFechar={fecharFormulario}
        />
      )}

      {itens.length === 0 && <TelaVazia />}
      {itens.length > 0 && buscando && (
        <section className="secao-cola" aria-labelledby="cola-achados">
          <h2 id="cola-achados">Resultados</h2>
          {achados.length === 0 && <NadaEncontrado />}
          <ListaCola itens={achados} aoEditar={setEditando} comGrupo />
        </section>
      )}
      {itens.length > 0 && !buscando && vista === 'inicio' && (
        <InicioCola
          key={itemAberto}
          itens={doFiltro}
          aberto={itens.find((item) => item.id === itemAberto)}
          aoEditar={setEditando}
        />
      )}
      {itens.length > 0 && !buscando && vista === 'todos' && (
        <section className="secao-cola" aria-labelledby="cola-todos">
          <h2 id="cola-todos">Todos os itens</h2>
          <ListaCola itens={doFiltro} aoEditar={setEditando} comGrupo />
        </section>
      )}
      {itens.length > 0 && !buscando && vista !== 'inicio' && vista !== 'todos' && (
        <GrupoCola key={vista} grupo={vista} itens={doGrupo(vista)} aoEditar={setEditando} />
      )}

      <ReferenciaRapida abrirEm={itemAberto} />
    </div>
  )
}

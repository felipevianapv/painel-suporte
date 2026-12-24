import { AvisoFiscal } from '../../components/AvisoFiscal.tsx'
import { BotaoCopiar } from '../../components/BotaoCopiar.tsx'
import { AcoesItem, CartaoItem, Selo } from '../../components/CartaoItem.tsx'
import { Icone } from '../../components/Icone.tsx'
import { FotosDoItem } from '../../components/fotos/FotosDoItem.tsx'
import { SeloFotos } from '../../components/fotos/SeloFotos.tsx'
import { excluirItem } from '../../db/estado.ts'
import { alternarFavorito, registrarRecente, usePreferencias } from '../../db/preferencias.ts'
import type { ItemCola } from '../../db/tipos.ts'
import { categoriaDe, grupoDoItem, NOME_DO_GRUPO } from './grupos.ts'

type Props = {
  item: ItemCola
  aoEditar: (id: string) => void
  destacado?: boolean
  /** Na busca e em "Ver todos", diz de qual grupo é o item. */
  comGrupo?: boolean
}

export function CartaoCola({ item, aoEditar, destacado = false, comGrupo = false }: Props) {
  const { favoritos, grupos } = usePreferencias()
  const favorito = favoritos.includes(item.id)
  const passosEmTexto = item.passos.map((passo, i) => `${i + 1}. ${passo}`).join('\n')
  const usar = () => registrarRecente(item.id)

  return (
    <CartaoItem
      id={item.id}
      titulo={item.titulo}
      destacado={destacado}
      aoAbrir={usar}
      selos={
        <>
          {item.tela && <Selo tipo="destaque">{item.tela}</Selo>}
          {item.fiscal && <Selo tipo="fiscal">FISCAL</Selo>}
          {comGrupo && <Selo>{NOME_DO_GRUPO[grupoDoItem(item, grupos)]}</Selo>}
          <SeloFotos donoId={item.id} />
        </>
      }
      acoes={
        <>
          {item.passos.length > 0 && (
            <span className="com-acoes__copiar">
              <BotaoCopiar texto={passosEmTexto} oQue={`passos de ${item.titulo}`} aoCopiar={usar} />
            </span>
          )}
          <button
            type="button"
            className="estrela"
            aria-pressed={favorito}
            aria-label={`Favorito: ${item.titulo}`}
            title={favorito ? 'Tirar dos favoritos' : 'Pôr nos favoritos'}
            onClick={() => alternarFavorito(item.id)}
          >
            <Icone nome="estrela" />
          </button>
        </>
      }
    >
      {item.fiscal && <AvisoFiscal />}
      {item.passos.length > 0 && (
        <div className="saida">
          <div className="saida__topo">
            <h4>Passos</h4>
            <BotaoCopiar texto={passosEmTexto} oQue="passos" aoCopiar={usar} />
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
        {item.tags.length > 0 && ` Tags: ${item.tags.join(', ')}.`}
      </p>
      <AcoesItem
        oQue={item.titulo}
        aoEditar={() => aoEditar(item.id)}
        aoExcluir={() => excluirItem('cola', item.id)}
      />
    </CartaoItem>
  )
}

type ListaProps = { itens: readonly ItemCola[]; aoEditar: (id: string) => void; comGrupo?: boolean }

export function ListaCola({ itens, aoEditar, comGrupo }: ListaProps) {
  return (
    <div className="lista-cola">
      {itens.map((item) => (
        <CartaoCola key={item.id} item={item} aoEditar={aoEditar} comGrupo={comGrupo} />
      ))}
    </div>
  )
}

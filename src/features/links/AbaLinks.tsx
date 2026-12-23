import { useState } from 'react'
import { BotaoCopiar } from '../../components/BotaoCopiar.tsx'
import { CampoBusca } from '../../components/Campos.tsx'
import { AcoesItem } from '../../components/CartaoItem.tsx'
import { NadaEncontrado, TelaVazia } from '../../components/TelaVazia.tsx'
import { useDestaque } from '../../components/useDestaque.ts'
import { explicarErro } from '../../db/db.ts'
import { excluirItem, reordenarLinks, useEstadoBanco } from '../../db/estado.ts'
import type { Link } from '../../db/tipos.ts'
import { buscaNormalizada } from '../../lib/buscaNormalizada.ts'
import { devolverFoco, idDoCartao } from '../../lib/foco.ts'
import { FormularioLink } from './FormularioLink.tsx'

const SEM_GRUPO = 'Sem grupo'

export function AbaLinks({ itemAberto }: { itemAberto: string | null }) {
  const { links } = useEstadoBanco().listas
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const grupos = [...new Set(links.map((l) => l.grupo).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  )
  const visiveis = buscaNormalizada(links, busca, (l) => [l.nome, l.url, l.grupo, l.nota])
  const buscando = busca.trim() !== ''

  /** Troca o link de lugar com o vizinho do mesmo grupo. */
  async function trocar(um: Link, outro: Link) {
    const nova = links.map((link) => {
      if (link.id === um.id) return outro
      return link.id === outro.id ? um : link
    })
    try {
      await reordenarLinks(nova)
      setErro(null)
      devolverFoco([idDoCartao(um.id)])
    } catch (e) {
      setErro(`Não consegui mudar a ordem. ${explicarErro(e)}`)
    }
  }

  return (
    <div className="pilha">
      <section className="cartao" aria-label="Buscar e adicionar links">
        {links.length > 0 && <CampoBusca rotulo="Buscar link" valor={busca} aoMudar={setBusca} />}
        <button
          type="button"
          className="botao botao--principal botao--curto"
          disabled={editando === 'novo'}
          onClick={() => setEditando('novo')}
        >
          Novo link
        </button>
        {erro && (
          <p className="campo__erro" role="alert">
            {erro}
          </p>
        )}
      </section>

      {editando === 'novo' && (
        <FormularioLink links={links} grupos={grupos} aoFechar={() => setEditando(null)} />
      )}
      {links.length === 0 && (
        <TelaVazia dica='Esta lista é sua: clique em "Novo link" para guardar o primeiro.' />
      )}
      {links.length > 0 && visiveis.length === 0 && <NadaEncontrado />}

      {[...grupos, ''].map((grupo) => {
        const doGrupo = visiveis.filter((link) => link.grupo === grupo)
        if (doGrupo.length === 0) return null
        return (
          <section key={grupo} className="pilha" aria-label={grupo || SEM_GRUPO}>
            <h2>{grupo || SEM_GRUPO}</h2>
            {doGrupo.map((link, i) =>
              editando === link.id ? (
                <FormularioLink
                  key={link.id}
                  item={link}
                  links={links}
                  grupos={grupos}
                  aoFechar={() => setEditando(null)}
                />
              ) : (
                <CartaoLink
                  key={link.id}
                  link={link}
                  destacado={link.id === itemAberto}
                  // Com a busca ligada, o vizinho da tela pode não ser o vizinho real.
                  aoSubir={!buscando && i > 0 ? () => trocar(link, doGrupo[i - 1]) : undefined}
                  aoDescer={
                    !buscando && i < doGrupo.length - 1
                      ? () => trocar(link, doGrupo[i + 1])
                      : undefined
                  }
                  aoEditar={() => setEditando(link.id)}
                />
              ),
            )}
          </section>
        )
      })}
    </div>
  )
}

type CartaoProps = {
  link: Link
  destacado: boolean
  /** Sem a função, o botão da seta fica desligado. */
  aoSubir?: () => Promise<void>
  aoDescer?: () => Promise<void>
  aoEditar: () => void
}

function CartaoLink({ link, destacado, aoSubir, aoDescer, aoEditar }: CartaoProps) {
  const ref = useDestaque<HTMLElement>(destacado)
  return (
    <article
      ref={ref}
      id={idDoCartao(link.id)}
      tabIndex={-1}
      className={`cartao item ${destacado ? 'item--destacado' : ''}`}
    >
      <div className="item__corpo item__corpo--solto">
        <a className="link" href={link.url} target="_blank" rel="noopener noreferrer">
          <strong>{link.nome}</strong>
          <span className="apagado">{link.url}</span>
          <span className="so-leitor"> (abre em outra aba)</span>
        </a>
        {link.nota && <p className="texto">{link.nota}</p>}
        <div className="linha">
          <BotaoCopiar texto={link.url} rotulo="Copiar link" oQue={link.nome} />
          <button
            type="button"
            className="botao"
            aria-label={`Subir ${link.nome}`}
            disabled={!aoSubir}
            onClick={() => void aoSubir?.()}
          >
            ↑
          </button>
          <button
            type="button"
            className="botao"
            aria-label={`Descer ${link.nome}`}
            disabled={!aoDescer}
            onClick={() => void aoDescer?.()}
          >
            ↓
          </button>
          <AcoesItem
            oQue={link.nome}
            aoEditar={aoEditar}
            aoExcluir={() => excluirItem('links', link.id)}
          />
        </div>
      </div>
    </article>
  )
}

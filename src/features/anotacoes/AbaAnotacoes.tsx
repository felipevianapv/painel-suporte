import { useState } from 'react'
import { BotaoCopiar } from '../../components/BotaoCopiar.tsx'
import { CampoBusca } from '../../components/Campos.tsx'
import { AcoesItem, Selo } from '../../components/CartaoItem.tsx'
import { FotosDoItem } from '../../components/fotos/FotosDoItem.tsx'
import { NadaEncontrado, TelaVazia } from '../../components/TelaVazia.tsx'
import { useDestaque } from '../../components/useDestaque.ts'
import { excluirItem, salvarItem, useEstadoBanco } from '../../db/estado.ts'
import { type Anotacao, baseNova } from '../../db/tipos.ts'
import { buscaNormalizada } from '../../lib/buscaNormalizada.ts'
import { devolverFoco, idDoCartao } from '../../lib/foco.ts'
import { dataHora } from '../../lib/formato.ts'
import { EditorAnotacao } from './EditorAnotacao.tsx'
import { guardarRascunho, lerRascunho, type Rascunho } from './rascunho.ts'

export function AbaAnotacoes({ itemAberto }: { itemAberto: string | null }) {
  const { anotacoes } = useEstadoBanco().listas
  const [busca, setBusca] = useState('')
  // Se saí da aba com o aviso de dado de cliente sem resposta, volta de onde parou.
  const [aberta, setAberta] = useState<Partial<Rascunho> & Pick<Rascunho, 'anotacao'> | null>(
    lerRascunho,
  )
  // A anotação aberta fica no editor, fora da lista. Se ficasse nela, mudaria
  // de lugar a cada salvamento e o cursor sairia do texto.
  const fechadas = anotacoes.filter((a) => a.id !== aberta?.anotacao.id)
  const visiveis = buscaNormalizada(fechadas, busca, (a) => [a.titulo, a.texto, ...a.tags])

  return (
    <div className="pilha">
      <section className="cartao" aria-label="Buscar e criar anotações">
        {anotacoes.length > 0 && (
          <CampoBusca rotulo="Buscar anotação" valor={busca} aoMudar={setBusca} />
        )}
        <button
          type="button"
          className="botao botao--principal botao--curto"
          disabled={aberta !== null}
          onClick={() => setAberta({ anotacao: anotacaoNova(), jaExiste: false })}
        >
          Nova anotação
        </button>
      </section>

      {aberta && (
        <EditorAnotacao
          key={aberta.anotacao.id}
          anotacao={aberta.anotacao}
          jaExiste={aberta.jaExiste ?? true}
          rascunho={aberta.campos}
          aoFechar={() => {
            guardarRascunho(null)
            setAberta(null)
            devolverFoco([idDoCartao(aberta.anotacao.id)])
          }}
        />
      )}
      {anotacoes.length === 0 && !aberta && (
        <TelaVazia dica='Esta lista é sua: clique em "Nova anotação" para escrever a primeira.' />
      )}
      {fechadas.length > 0 && visiveis.length === 0 && <NadaEncontrado />}

      {visiveis.map((anotacao) => (
        <CartaoAnotacao
          key={anotacao.id}
          anotacao={anotacao}
          destacado={anotacao.id === itemAberto}
          // Uma por vez: primeiro "Concluir" a que está aberta.
          aoEditar={aberta ? undefined : () => setAberta({ anotacao })}
        />
      ))}
    </div>
  )
}

/** Já nasce com id, para os salvamentos seguidos caírem no mesmo registro. */
function anotacaoNova(): Anotacao {
  return {
    ...baseNova(),
    id: crypto.randomUUID(),
    criadoEm: new Date().toISOString(),
    titulo: '',
    texto: '',
    tags: [],
    fixada: false,
  }
}

type CartaoProps = { anotacao: Anotacao; destacado: boolean; aoEditar?: () => void }

function CartaoAnotacao({ anotacao, destacado, aoEditar }: CartaoProps) {
  const ref = useDestaque<HTMLElement>(destacado)
  const { id, titulo, texto, tags, fixada, atualizadoEm } = anotacao

  return (
    <article
      ref={ref}
      id={idDoCartao(id)}
      tabIndex={-1}
      className={`cartao cartao--roxo item ${destacado ? 'item--destacado' : ''}`}
    >
      <div className="item__corpo item__corpo--solto">
        <div className="saida__topo">
          <h2>{titulo}</h2>
          {texto && <BotaoCopiar texto={texto} oQue={titulo} />}
        </div>
        {(fixada || tags.length > 0) && (
          <div className="selos">
            {fixada && <Selo tipo="dourado">Fixada</Selo>}
            {tags.map((tag) => (
              <Selo key={tag}>{tag}</Selo>
            ))}
          </div>
        )}
        {texto && <p className="texto">{texto}</p>}
        <FotosDoItem donoTipo="anotacoes" donoId={id} />
        <p className="apagado">Atualizada em {dataHora(atualizadoEm)}.</p>
        <AcoesItem
          oQue={titulo}
          aoEditar={aoEditar}
          aoExcluir={() => excluirItem('anotacoes', id)}
          extra={{
            rotulo: fixada ? 'Desafixar' : 'Fixar no topo',
            aoClicar: () => salvarItem('anotacoes', { ...anotacao, fixada: !fixada }),
          }}
        />
      </div>
    </article>
  )
}

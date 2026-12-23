import { useState } from 'react'
import { AvisoFiscal } from '../../components/AvisoFiscal.tsx'
import { CampoBusca } from '../../components/Campos.tsx'
import { AcoesItem, CartaoItem, Selo } from '../../components/CartaoItem.tsx'
import { FotosDoItem } from '../../components/fotos/FotosDoItem.tsx'
import { SeloFotos } from '../../components/fotos/SeloFotos.tsx'
import { NadaEncontrado, TelaVazia } from '../../components/TelaVazia.tsx'
import { TextoRotulado } from '../../components/TextoRotulado.tsx'
import { excluirItem, useEstadoBanco } from '../../db/estado.ts'
import type { Rejeicao } from '../../db/tipos.ts'
import { buscaNormalizada } from '../../lib/buscaNormalizada.ts'
import { dataHora } from '../../lib/formato.ts'
import { type FormularioChamada, formularioDaRejeicao } from '../../lib/montarChamada.ts'
import { FormularioRejeicao } from './FormularioRejeicao.tsx'

type Props = {
  itemAberto: string | null
  aoGerarChamada: (form: FormularioChamada) => void
}

export function ListaRejeicoes({ itemAberto, aoGerarChamada }: Props) {
  const { rejeicoes } = useEstadoBanco().listas
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<string | null>(null)

  const visiveis = buscaNormalizada(rejeicoes, busca, (r) => [
    r.codigo,
    r.mensagem,
    r.causa,
    r.orientacao,
    r.tipo,
  ])

  return (
    <>
      <section className="cartao cartao--roxo" aria-label="Buscar e cadastrar rejeições">
        <CampoBusca rotulo="Buscar por código ou mensagem" valor={busca} aoMudar={setBusca} />
        <button
          type="button"
          className="botao botao--principal botao--curto"
          disabled={editando === 'novo'}
          onClick={() => setEditando('novo')}
        >
          Cadastrar erro novo
        </button>
      </section>

      {editando === 'novo' && <FormularioRejeicao aoFechar={() => setEditando(null)} />}
      {rejeicoes.length === 0 && <TelaVazia />}
      {rejeicoes.length > 0 && visiveis.length === 0 && <NadaEncontrado />}

      {visiveis.map((rejeicao) =>
        editando === rejeicao.id ? (
          <FormularioRejeicao
            key={rejeicao.id}
            item={rejeicao}
            aoFechar={() => setEditando(null)}
          />
        ) : (
          <CartaoRejeicao
            key={rejeicao.id}
            rejeicao={rejeicao}
            destacado={rejeicao.id === itemAberto}
            aoEditar={() => setEditando(rejeicao.id)}
            aoGerar={() => aoGerarChamada(formularioDaRejeicao(rejeicao))}
          />
        ),
      )}
    </>
  )
}

type CartaoProps = {
  rejeicao: Rejeicao
  destacado: boolean
  aoEditar: () => void
  aoGerar: () => void
}

function CartaoRejeicao({ rejeicao, destacado, aoEditar, aoGerar }: CartaoProps) {
  const { codigo, mensagem, causa, orientacao, tipo, fiscal, origem } = rejeicao
  return (
    <CartaoItem
      id={rejeicao.id}
      tipo="roxo"
      titulo={mensagem || `Rejeição ${codigo}`}
      destacado={destacado}
      selos={
        <>
          {codigo && <Selo tipo="dourado">{codigo}</Selo>}
          {fiscal && <Selo tipo="fiscal">FISCAL</Selo>}
          {tipo && <Selo>{tipo}</Selo>}
          <SeloFotos donoId={rejeicao.id} />
        </>
      }
    >
      {fiscal && <AvisoFiscal />}
      <TextoRotulado rotulo="Mensagem da SEFAZ" texto={mensagem} copiar />
      <TextoRotulado rotulo="Causa" texto={causa} />
      <TextoRotulado rotulo="O que fazer" texto={orientacao} copiar />
      <FotosDoItem donoTipo="rejeicoes" donoId={rejeicao.id} />
      <button type="button" className="botao botao--principal botao--curto" onClick={aoGerar}>
        Gerar texto para a chamada
      </button>
      <p className="apagado">
        Origem: {origem}. Criado em {dataHora(rejeicao.criadoEm)}, atualizado em{' '}
        {dataHora(rejeicao.atualizadoEm)}.
      </p>
      <AcoesItem
        oQue={codigo ? `rejeição ${codigo}` : mensagem}
        aoEditar={aoEditar}
        aoExcluir={() => excluirItem('rejeicoes', rejeicao.id)}
      />
    </CartaoItem>
  )
}

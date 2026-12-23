import { useState } from 'react'
import { CampoBusca, CampoTexto } from '../../components/Campos.tsx'
import { AcoesItem, CartaoItem, Selo } from '../../components/CartaoItem.tsx'
import { FormularioItem } from '../../components/FormularioItem.tsx'
import { NadaEncontrado, TelaVazia } from '../../components/TelaVazia.tsx'
import { TextoRotulado } from '../../components/TextoRotulado.tsx'
import { excluirItem, salvarItem, useEstadoBanco } from '../../db/estado.ts'
import { baseNova, type MensagemSistema } from '../../db/tipos.ts'
import { buscaNormalizada } from '../../lib/buscaNormalizada.ts'

export function ListaMensagensSistema({ itemAberto }: { itemAberto: string | null }) {
  const { mensagensSistema } = useEstadoBanco().listas
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<string | null>(null)
  const visiveis = buscaNormalizada(mensagensSistema, busca, (m) => [
    m.mensagem,
    m.onde,
    m.causa,
    m.acao,
  ])

  return (
    <>
      <section className="cartao cartao--petroleo" aria-label="Buscar e cadastrar mensagens">
        <CampoBusca rotulo="Buscar mensagem do sistema" valor={busca} aoMudar={setBusca} />
        <button
          type="button"
          className="botao botao--principal botao--curto"
          disabled={editando === 'novo'}
          onClick={() => setEditando('novo')}
        >
          Nova mensagem
        </button>
      </section>

      {editando === 'novo' && <Formulario aoFechar={() => setEditando(null)} />}
      {mensagensSistema.length === 0 && <TelaVazia />}
      {mensagensSistema.length > 0 && visiveis.length === 0 && <NadaEncontrado />}

      {visiveis.map((item) =>
        editando === item.id ? (
          <Formulario key={item.id} item={item} aoFechar={() => setEditando(null)} />
        ) : (
          <CartaoItem
            key={item.id}
            id={item.id}
            tipo="petroleo"
            titulo={item.mensagem}
            destacado={item.id === itemAberto}
            selos={item.onde && <Selo tipo="dourado">{item.onde}</Selo>}
          >
            <TextoRotulado rotulo="Causa" texto={item.causa} />
            <TextoRotulado rotulo="O que fazer" texto={item.acao} copiar />
            <p className="apagado">Origem: {item.origem}.</p>
            <AcoesItem
              oQue={item.mensagem}
              aoEditar={() => setEditando(item.id)}
              aoExcluir={() => excluirItem('mensagensSistema', item.id)}
            />
          </CartaoItem>
        ),
      )}
    </>
  )
}

function Formulario({ item, aoFechar }: { item?: MensagemSistema; aoFechar: () => void }) {
  const [mensagem, setMensagem] = useState(item?.mensagem ?? '')
  const [onde, setOnde] = useState(item?.onde ?? '')
  const [causa, setCausa] = useState(item?.causa ?? '')
  const [acao, setAcao] = useState(item?.acao ?? '')

  async function salvar() {
    await salvarItem('mensagensSistema', {
      ...(item ?? baseNova()),
      mensagem: mensagem.trim(),
      onde: onde.trim(),
      causa: causa.trim(),
      acao: acao.trim(),
    })
    aoFechar()
  }

  return (
    <FormularioItem
      itemId={item?.id}
      titulo={item ? 'Editar mensagem do sistema' : 'Nova mensagem do sistema'}
      faltando={mensagem.trim() ? [] : ['Mensagem']}
      textos={[mensagem, onde, causa, acao]}
      aoSalvar={salvar}
      aoCancelar={aoFechar}
    >
      <CampoTexto rotulo="Mensagem" valor={mensagem} aoMudar={setMensagem} linhas={2} />
      <CampoTexto rotulo="Onde aparece" valor={onde} aoMudar={setOnde} />
      <CampoTexto rotulo="Causa" valor={causa} aoMudar={setCausa} linhas={2} />
      <CampoTexto rotulo="O que fazer" valor={acao} aoMudar={setAcao} linhas={3} />
    </FormularioItem>
  )
}

import { useState } from 'react'
import { BotaoCopiar } from '../../components/BotaoCopiar.tsx'
import { CampoBusca, CampoTexto } from '../../components/Campos.tsx'
import { AcoesItem } from '../../components/CartaoItem.tsx'
import { FormularioItem } from '../../components/FormularioItem.tsx'
import { NadaEncontrado, TelaVazia } from '../../components/TelaVazia.tsx'
import { useDestaque } from '../../components/useDestaque.ts'
import { contarUso, excluirItem, salvarItem, useEstadoBanco } from '../../db/estado.ts'
import { baseNova, type MensagemWhatsapp } from '../../db/tipos.ts'
import { buscaNormalizada } from '../../lib/buscaNormalizada.ts'
import { idDoCartao } from '../../lib/foco.ts'
import { plural } from '../../lib/formato.ts'
import { extrairVariaveis, preencherVariaveis } from '../../lib/variaveis.ts'

export function AbaWhatsapp({ itemAberto }: { itemAberto: string | null }) {
  const { listas, situacao } = useEstadoBanco()
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<string | null>(null)

  // A ordem fica parada enquanto a aba está aberta. Se mudasse a cada
  // "Copiar", o cartão pularia de lugar debaixo do mouse.
  const [usosAoAbrir, setUsosAoAbrir] = useState<Map<string, number> | null>(null)
  if (usosAoAbrir === null && situacao === 'pronto') {
    setUsosAoAbrir(new Map(listas.whatsapp.map((m) => [m.id, m.usos])))
  }
  const usosDe = (m: MensagemWhatsapp) => usosAoAbrir?.get(m.id) ?? 0

  const ordenadas = [...listas.whatsapp].sort((a, b) => usosDe(b) - usosDe(a))
  const visiveis = buscaNormalizada(ordenadas, busca, (m) => [m.titulo, m.texto])

  return (
    <div className="pilha">
      <section className="cartao" aria-label="Buscar e criar mensagens">
        <CampoBusca rotulo="Buscar mensagem" valor={busca} aoMudar={setBusca} />
        <div className="linha linha--espalhada">
          <span className="apagado">As mais usadas aparecem primeiro.</span>
          <button
            type="button"
            className="botao botao--principal"
            disabled={editando === 'novo'}
            onClick={() => setEditando('novo')}
          >
            Nova mensagem
          </button>
        </div>
        <p className="apagado">
          Não cole dados de cliente aqui (CNPJ, senha, ID de acesso remoto).
        </p>
      </section>

      {editando === 'novo' && <Formulario aoFechar={() => setEditando(null)} />}
      {ordenadas.length === 0 && (
        <TelaVazia dica='Ou clique em "Nova mensagem" para criar a primeira.' />
      )}
      {ordenadas.length > 0 && visiveis.length === 0 && <NadaEncontrado />}

      {visiveis.map((mensagem) =>
        editando === mensagem.id ? (
          <Formulario key={mensagem.id} item={mensagem} aoFechar={() => setEditando(null)} />
        ) : (
          <CartaoMensagem
            key={mensagem.id}
            mensagem={mensagem}
            destacado={mensagem.id === itemAberto}
            aoEditar={() => setEditando(mensagem.id)}
          />
        ),
      )}
    </div>
  )
}

type CartaoProps = { mensagem: MensagemWhatsapp; destacado: boolean; aoEditar: () => void }

function CartaoMensagem({ mensagem, destacado, aoEditar }: CartaoProps) {
  const ref = useDestaque<HTMLElement>(destacado)
  const [preenchendo, setPreenchendo] = useState(false)
  const [valores, setValores] = useState<Record<string, string>>({})
  const { id, titulo, texto, textoOriginal, usos } = mensagem

  const variaveis = extrairVariaveis(texto)
  const pronto = preencherVariaveis(texto, valores)
  const falta = variaveis.some((nome) => !valores[nome]?.trim())
  const contar = () => void contarUso(id)

  return (
    <article
      ref={ref}
      id={idDoCartao(id)}
      tabIndex={-1}
      className={`cartao cartao--petroleo item ${destacado ? 'item--destacado' : ''}`}
    >
      <div className="item__corpo item__corpo--solto">
        <div className="saida__topo">
          <h2>{titulo}</h2>
          {variaveis.length === 0 ? (
            <BotaoCopiar principal texto={texto} oQue={titulo} aoCopiar={contar} />
          ) : (
            <button
              type="button"
              className="botao botao--principal"
              aria-expanded={preenchendo}
              onClick={() => setPreenchendo(!preenchendo)}
            >
              Preencher e copiar<span className="so-leitor"> {titulo}</span>
            </button>
          )}
        </div>
        <p className="saida texto">{preenchendo ? pronto : texto}</p>

        {preenchendo && variaveis.length > 0 && (
          <div className="saida">
            {variaveis.map((nome) => (
              <CampoTexto
                key={nome}
                rotulo={nome}
                valor={valores[nome] ?? ''}
                aoMudar={(valor) => setValores({ ...valores, [nome]: valor })}
              />
            ))}
            <div className="linha">
              <BotaoCopiar principal texto={pronto} oQue={titulo} desativado={falta} aoCopiar={contar} />
              {falta && <span className="apagado">Preencha tudo para copiar.</span>}
            </div>
          </div>
        )}

        <p className="apagado">
          {usos === 0 ? 'Ainda não usada.' : `Copiada ${plural(usos, 'vez', 'vezes')}.`}
        </p>
        <AcoesItem
          oQue={titulo}
          aoEditar={aoEditar}
          aoExcluir={() => excluirItem('whatsapp', id)}
          extra={
            textoOriginal !== null && textoOriginal !== texto
              ? {
                  rotulo: 'Restaurar original',
                  aoClicar: () => salvarItem('whatsapp', { ...mensagem, texto: textoOriginal }),
                }
              : undefined
          }
        />
      </div>
    </article>
  )
}

function Formulario({ item, aoFechar }: { item?: MensagemWhatsapp; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState(item?.titulo ?? '')
  const [texto, setTexto] = useState(item?.texto ?? '')

  async function salvar() {
    await salvarItem('whatsapp', {
      ...(item ?? { ...baseNova(), fixa: false, textoOriginal: null, usos: 0 }),
      titulo: titulo.trim(),
      texto: texto.trim(),
    })
    aoFechar()
  }

  return (
    <FormularioItem
      itemId={item?.id}
      titulo={item ? 'Editar mensagem' : 'Nova mensagem'}
      faltando={[!titulo.trim() && 'Título', !texto.trim() && 'Texto'].filter((x) => x !== false)}
      textos={[titulo, texto]}
      aoSalvar={salvar}
      aoCancelar={aoFechar}
    >
      <CampoTexto rotulo="Título" valor={titulo} aoMudar={setTitulo} />
      <CampoTexto
        rotulo="Texto"
        valor={texto}
        aoMudar={setTexto}
        linhas={3}
        ajuda="Use {nome} ou {hora} no lugar do que muda. Na hora de copiar, o painel pergunta."
      />
    </FormularioItem>
  )
}

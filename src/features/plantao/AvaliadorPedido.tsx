import { useState } from 'react'
import { BotaoCopiar } from '../../components/BotaoCopiar.tsx'
import { Opcoes } from '../../components/Opcoes.tsx'
import type { Status } from '../../lib/statusAgora.ts'
import { mensagemNaoEntra } from './textos.ts'

type Decisao = 'entra' | 'nao-entra'

const OUTRO = 'outro'

const MOTIVOS: Record<Decisao, readonly { valor: string; rotulo: string }[]> = {
  entra: [
    { valor: 'para a operação do cliente', rotulo: 'Para a operação' },
    { valor: 'compromete a operação do cliente', rotulo: 'Compromete a operação' },
    { valor: OUTRO, rotulo: 'Outro motivo' },
  ],
  'nao-entra': [
    { valor: 'é dúvida e não para a operação do cliente', rotulo: 'Dúvida' },
    { valor: 'é treinamento e não para a operação do cliente', rotulo: 'Treinamento' },
    { valor: 'é relatório e não para a operação do cliente', rotulo: 'Relatório' },
    { valor: 'é rejeição que não impede a venda', rotulo: 'Rejeição que não impede venda' },
    { valor: OUTRO, rotulo: 'Outro motivo' },
  ],
}

export function AvaliadorPedido({ status }: { status: Status }) {
  const [pedido, setPedido] = useState('')
  const [decisao, setDecisao] = useState<Decisao | null>(null)
  const [motivo, setMotivo] = useState<string | null>(null)
  const [outroMotivo, setOutroMotivo] = useState('')

  function decidir(nova: Decisao | null) {
    setDecisao(nova)
    setMotivo(null)
    setOutroMotivo('')
  }

  const semPedido = pedido.trim() === ''
  const frase = motivo === OUTRO ? outroMotivo.trim() : motivo
  const resposta = decisao && frase ? `${decisao === 'entra' ? 'entra' : 'não entra'}: ${frase}` : null

  return (
    <section className="cartao" aria-labelledby="avaliador-titulo">
      <h2 id="avaliador-titulo">Avaliador de pedido</h2>
      <p className="apagado">Quem decide é você. O painel só monta o texto.</p>

      {status.situacao === 'expediente' && (
        <p className="aviso">
          Agora é expediente normal, então o pedido segue o atendimento comum. O avaliador é para os
          horários de plantão.
        </p>
      )}

      <div className="campo">
        <label htmlFor="pedido">O que o cliente pediu</label>
        <textarea
          id="pedido"
          rows={3}
          value={pedido}
          onChange={(e) => {
            setPedido(e.target.value)
            // Pedido diferente pede decisão nova.
            decidir(null)
          }}
        />
      </div>

      <div className="linha">
        <button
          type="button"
          className="botao"
          aria-pressed={decisao === 'entra'}
          disabled={semPedido}
          onClick={() => decidir('entra')}
        >
          Entra no plantão
        </button>
        <button
          type="button"
          className="botao"
          aria-pressed={decisao === 'nao-entra'}
          disabled={semPedido}
          onClick={() => decidir('nao-entra')}
        >
          Não entra
        </button>
        {semPedido && <span className="apagado">Escreva o pedido para liberar os botões.</span>}
      </div>

      {decisao && (
        <>
          {/* A "key" recria o grupo quando a decisão muda. */}
          <Opcoes
            key={decisao}
            titulo="Por quê?"
            opcoes={MOTIVOS[decisao]}
            escolhida={motivo}
            aoEscolher={setMotivo}
          />
          {motivo === OUTRO && (
            <div className="campo">
              <label htmlFor="outro-motivo">Motivo, em uma frase</label>
              <input
                id="outro-motivo"
                value={outroMotivo}
                onChange={(e) => setOutroMotivo(e.target.value)}
              />
            </div>
          )}
        </>
      )}

      {resposta && (
        <div className="saida">
          <div className="saida__topo">
            <h3>Resposta</h3>
            <BotaoCopiar texto={resposta} oQue="resposta" />
          </div>
          <p className="saida__texto">{resposta}</p>
        </div>
      )}

      {decisao === 'nao-entra' && status.situacao !== 'expediente' && status.proximoExpediente && (
        <MensagemCliente texto={mensagemNaoEntra(status.situacao, status.proximoExpediente)} />
      )}
    </section>
  )
}

function MensagemCliente({ texto }: { texto: string }) {
  return (
    <div className="saida">
      <div className="saida__topo">
        <h3>Mensagem para o cliente</h3>
        <BotaoCopiar principal texto={texto} oQue="mensagem para o cliente" />
      </div>
      <p className="saida__texto">{texto}</p>
      <p className="apagado">Se o próximo dia for feriado, ajuste o horário antes de enviar.</p>
    </div>
  )
}

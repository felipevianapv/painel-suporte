import { useEffect, useRef, useState } from 'react'
import { lerTextoDaFoto, type Progresso } from '../../lib/ocr.ts'
import { BotaoCopiar } from '../BotaoCopiar.tsx'
import { CampoTexto } from '../Campos.tsx'

/** Para onde o texto lido pode ir, além de copiar. */
export type UsoDoTexto = { rotulo: string; aoUsar: (texto: string) => void }

type Props = { imagem: Blob; uso?: UsoDoTexto }

type Fase =
  | { nome: 'parado' }
  | { nome: 'lendo'; progresso: Progresso }
  | { nome: 'lido'; texto: string }
  | { nome: 'erro' }

/** Leitura opcional do texto da foto (OCR). */
export function LerTexto({ imagem, uso }: Props) {
  const [fase, setFase] = useState<Fase>({ nome: 'parado' })
  const cancelarRef = useRef<AbortController | null>(null)

  // Fechou a janela ou trocou de foto: para a leitura.
  useEffect(() => () => cancelarRef.current?.abort(), [])

  async function ler() {
    const cancelar = new AbortController()
    cancelarRef.current = cancelar
    setFase({ nome: 'lendo', progresso: { etapa: 'Abrindo o leitor', parte: 0 } })
    try {
      const texto = await lerTextoDaFoto(
        imagem,
        (progresso) => {
          if (!cancelar.signal.aborted) setFase({ nome: 'lendo', progresso })
        },
        cancelar.signal,
      )
      setFase({ nome: 'lido', texto })
    } catch {
      setFase({ nome: cancelar.signal.aborted ? 'parado' : 'erro' })
    }
  }

  if (fase.nome === 'lendo') {
    const { etapa, parte } = fase.progresso
    return (
      <div className="saida">
        <label className="leitura">
          <span>{etapa}...</span>
          <progress value={parte} max={1} />
        </label>
        <button
          type="button"
          className="botao botao--curto"
          onClick={() => cancelarRef.current?.abort()}
        >
          Cancelar leitura
        </button>
      </div>
    )
  }

  if (fase.nome === 'lido') {
    return (
      <div className="saida">
        <CampoTexto
          rotulo="Texto lido"
          linhas={6}
          valor={fase.texto}
          aoMudar={(texto) => setFase({ nome: 'lido', texto })}
          ajuda="O OCR erra. Confira antes de salvar. Causa e solução quem escreve sou eu."
        />
        {fase.texto === '' && <p className="apagado">Não achei texto nesta foto.</p>}
        <div className="linha">
          {uso && (
            <button
              type="button"
              className="botao botao--principal"
              disabled={fase.texto.trim() === ''}
              onClick={() => uso.aoUsar(fase.texto.trim())}
            >
              {uso.rotulo}
            </button>
          )}
          <BotaoCopiar texto={fase.texto} oQue="texto lido" desativado={fase.texto === ''} />
        </div>
      </div>
    )
  }

  return (
    <div className="saida">
      {fase.nome === 'erro' && (
        <p className="aviso aviso--erro" role="alert">
          Não consegui ler a foto. Recarregue a página e tente de novo. A foto continua guardada.
        </p>
      )}
      <button type="button" className="botao botao--curto" onClick={() => void ler()}>
        {fase.nome === 'erro' ? 'Tentar de novo' : 'Ler texto da foto'}
      </button>
      <p className="apagado">
        A leitura é feita aqui no navegador. A foto não é enviada para lugar nenhum.
      </p>
    </div>
  )
}

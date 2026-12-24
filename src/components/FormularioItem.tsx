import { type ReactNode, useEffect, useRef, useState } from 'react'
import { explicarErro } from '../db/db.ts'
import { useSegurarAtualizacao } from '../db/estado.ts'
import { trechosSensiveis } from '../lib/detectarDadoSensivel.ts'
import { devolverFoco, idDoCartao } from '../lib/foco.ts'
import { AvisoDadoSensivel } from './AvisoDadoSensivel.tsx'

type Props = {
  titulo: string
  /** Item em edição. Ao fechar, o foco volta para o cartão dele. */
  itemId?: string
  /** Nomes dos campos obrigatórios que ainda estão vazios. */
  faltando: string[]
  /** Tudo que foi digitado, para procurar dado de cliente antes de salvar. */
  textos: string[]
  aoSalvar: () => Promise<void>
  aoCancelar: () => void
  children: ReactNode
}

/** Moldura de todo formulário de criar e editar. Os campos vêm de fora. */
export function FormularioItem({
  titulo,
  itemId,
  faltando,
  textos,
  aoSalvar,
  aoCancelar,
  children,
}: Props) {
  useSegurarAtualizacao()
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [gravando, setGravando] = useState(false)
  const [perguntando, setPerguntando] = useState(false)
  // O que já estava guardado no item não pergunta de novo.
  const [antigos] = useState(() => trechosSensiveis(textos.join('\n')))
  const suspeitos = trechosSensiveis(textos.join('\n')).filter((t) => !antigos.includes(t))
  const ref = useRef<HTMLFormElement>(null)

  const focarNoComeco = () => ref.current?.querySelector<HTMLElement>('input, textarea')?.focus()

  // Ao abrir, foco no primeiro campo. Ao fechar, no cartão ou no botão que abriu.
  const [botaoDeOrigem] = useState(() => document.activeElement)
  useEffect(() => {
    focarNoComeco()
    return () => devolverFoco([itemId && idDoCartao(itemId), botaoDeOrigem])
  }, [itemId, botaoDeOrigem])

  async function enviar(guardarMesmoAssim = false) {
    setTentou(true)
    if (faltando.length > 0) return
    if (suspeitos.length > 0 && !guardarMesmoAssim) return setPerguntando(true)
    setPerguntando(false)
    setGravando(true)
    try {
      await aoSalvar()
    } catch (e) {
      setErro(`Não consegui salvar. ${explicarErro(e)}`)
      setGravando(false)
    }
  }

  return (
    <form
      ref={ref}
      className="cartao"
      aria-label={titulo}
      onSubmit={(e) => {
        e.preventDefault()
        void enviar()
      }}
    >
      <h2>{titulo}</h2>
      {children}
      <div role="alert">
        {tentou && faltando.length > 0 && (
          <p className="campo__erro">Falta: {faltando.join(', ')}.</p>
        )}
        {erro && <p className="campo__erro">{erro}</p>}
      </div>
      {perguntando && suspeitos.length > 0 && (
        <AvisoDadoSensivel
          trechos={suspeitos}
          aoGuardar={() => void enviar(true)}
          aoVoltar={() => {
            setPerguntando(false)
            focarNoComeco()
          }}
        />
      )}
      <div className="linha">
        <button type="submit" className="botao botao--principal" disabled={gravando}>
          Salvar
        </button>
        <button type="button" className="botao" onClick={aoCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

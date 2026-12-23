import { useEffect, useState } from 'react'

type Props = {
  texto: string
  rotulo?: string
  /** Completa o nome para leitores de tela, ex.: "Copiar Descrição". */
  oQue?: string
  desativado?: boolean
  /** Botão dourado, para a ação mais importante da tela. */
  principal?: boolean
  aoCopiar?: () => void
}

const TEMPO_AVISO_MS = 1500

const CLASSE_AVISO = { copiado: 'botao--sucesso', erro: 'botao--erro' }

export function BotaoCopiar({
  texto,
  rotulo = 'Copiar',
  oQue,
  desativado = false,
  principal = false,
  aoCopiar,
}: Props) {
  const [aviso, setAviso] = useState<'copiado' | 'erro' | null>(null)

  useEffect(() => {
    if (aviso === null) return
    const timer = window.setTimeout(() => setAviso(null), TEMPO_AVISO_MS)
    return () => window.clearTimeout(timer)
  }, [aviso])

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      setAviso('copiado')
      aoCopiar?.()
    } catch {
      setAviso('erro')
    }
  }

  return (
    <button
      type="button"
      className={['botao', principal && 'botao--principal', aviso && CLASSE_AVISO[aviso]]
        .filter(Boolean)
        .join(' ')}
      disabled={desativado}
      onClick={() => void copiar()}
    >
      <span aria-live="polite">
        {aviso === 'copiado' && <span className="botao__aviso">Copiado!</span>}
        {aviso === 'erro' && <span className="botao__aviso">Não deu para copiar</span>}
        {aviso === null && rotulo}
      </span>
      {aviso === null && oQue && <span className="so-leitor"> {oQue}</span>}
    </button>
  )
}

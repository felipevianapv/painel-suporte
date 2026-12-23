import { detectarDadoSensivel, NOME_DADO_SENSIVEL } from '../lib/detectarDadoSensivel.ts'

type Props = {
  /** Os pedaços do texto que parecem dado de cliente. */
  trechos: string[]
  aoGuardar: () => void
  aoVoltar: () => void
}

/** Pergunta antes de guardar algo que parece dado de cliente. Só avisa. */
export function AvisoDadoSensivel({ trechos, aoGuardar, aoVoltar }: Props) {
  const tipos = detectarDadoSensivel(trechos.join('\n')).map((tipo) => NOME_DADO_SENSIVEL[tipo])
  return (
    <div className="aviso aviso--pergunta" role="alert">
      <p>
        <strong>Parece dado de cliente. Quer mesmo guardar?</strong>
      </p>
      <p>
        Achei: {trechos.join(', ')} (pode ser {tipos.join(' ou ')}).
      </p>
      <div className="linha">
        <button type="button" className="botao" onClick={aoVoltar}>
          Voltar e editar
        </button>
        <button type="button" className="botao" onClick={aoGuardar}>
          Guardar assim mesmo
        </button>
      </div>
    </div>
  )
}

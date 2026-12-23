import { BotaoCopiar } from './BotaoCopiar.tsx'

type Props = { rotulo: string; texto: string; copiar?: boolean }

/** Título pequeno com um texto embaixo. Sem texto, não mostra nada. */
export function TextoRotulado({ rotulo, texto, copiar = false }: Props) {
  if (!texto) return null
  return (
    <div className="saida">
      <div className="saida__topo">
        <h4>{rotulo}</h4>
        {copiar && <BotaoCopiar texto={texto} oQue={rotulo} />}
      </div>
      <p className="texto">{texto}</p>
    </div>
  )
}

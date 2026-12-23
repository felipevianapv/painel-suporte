import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react'

type Props = {
  titulo: string
  aoFechar: () => void
  aoApertarTecla?: (evento: KeyboardEvent) => void
  children: ReactNode
}

/** Janela por cima da página. O <dialog> já prende o foco e fecha com Esc. */
export function Janela({ titulo, aoFechar, aoApertarTecla, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const janela = ref.current
    janela?.showModal()
    // Fechar antes de sumir devolve o foco para onde ele estava.
    return () => janela?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="janela"
      aria-label={titulo}
      onKeyDown={aoApertarTecla}
      onClose={(e) => {
        if (!e.currentTarget.open) aoFechar()
      }}
    >
      <div className="saida__topo">
        <h2>{titulo}</h2>
        <button type="button" className="botao" onClick={aoFechar}>
          Fechar
        </button>
      </div>
      {children}
    </dialog>
  )
}

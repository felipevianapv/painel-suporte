import { useCallback } from 'react'

type Props = { imagem: Blob; descricao: string; className?: string }

/** Mostra uma foto guardada. O endereço temporário é desfeito ao sair da tela. */
export function Imagem({ imagem, descricao, className }: Props) {
  const ligar = useCallback(
    (elemento: HTMLImageElement) => {
      const endereco = URL.createObjectURL(imagem)
      elemento.src = endereco
      return () => URL.revokeObjectURL(endereco)
    },
    [imagem],
  )
  return <img ref={ligar} alt={descricao} className={className} />
}

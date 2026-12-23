import { useId } from 'react'

type Props<T extends string> = {
  titulo: string
  opcoes: readonly { valor: T; rotulo: string; desativada?: boolean }[]
  escolhida: T | null
  aoEscolher: (valor: T) => void
  /** Mensagem em vermelho quando a escolha está faltando. */
  erro?: string
}

/** Grupo de opções em que só uma pode ser marcada. */
export function Opcoes<T extends string>({ titulo, opcoes, escolhida, aoEscolher, erro }: Props<T>) {
  const id = useId()

  return (
    <fieldset className="opcoes" aria-describedby={erro ? `${id}-erro` : undefined}>
      <legend>{titulo}</legend>
      <div className="opcoes__lista">
        {opcoes.map(({ valor, rotulo, desativada }) => (
          <label key={valor} className="opcao">
            <input
              type="radio"
              name={id}
              checked={valor === escolhida}
              disabled={desativada}
              onChange={() => aoEscolher(valor)}
            />
            {rotulo}
          </label>
        ))}
      </div>
      {erro && (
        <p id={`${id}-erro`} className="campo__erro">
          {erro}
        </p>
      )}
    </fieldset>
  )
}

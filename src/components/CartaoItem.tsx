import { type ReactNode, useRef, useState } from 'react'
import { explicarErro } from '../db/db.ts'
import { devolverFoco, idDoCartao } from '../lib/foco.ts'
import { useDestaque } from './useDestaque.ts'

type CartaoProps = {
  id: string
  titulo: string
  /** Etiquetas ao lado do título: tela, fiscal, tags. */
  selos?: ReactNode
  /** Veio da busca global: abre e rola até ele. */
  destacado?: boolean
  aoAbrir?: () => void
  /** Botões que funcionam com o cartão fechado. Deixa o cartão mais baixo. */
  acoes?: ReactNode
  children: ReactNode
}

/** Cartão recolhível de uma lista. */
export function CartaoItem({
  id,
  titulo,
  selos,
  destacado = false,
  aoAbrir,
  acoes,
  children,
}: CartaoProps) {
  const ref = useDestaque<HTMLDetailsElement>(destacado)

  const cartao = (
    <details
      ref={ref}
      id={idDoCartao(id)}
      className={`cartao item ${destacado ? 'item--destacado' : ''}`}
      onToggle={(e) => e.currentTarget.open && aoAbrir?.()}
    >
      <summary className="item__resumo">
        <h3>{titulo}</h3>
        {selos && <span className="selos">{selos}</span>}
      </summary>
      <div className="item__corpo">{children}</div>
    </details>
  )
  if (!acoes) return cartao

  // Ao lado do cartão, e não dentro do título: um botão dentro de outro
  // confunde o teclado e o leitor de tela.
  return (
    <div className="com-acoes">
      {cartao}
      <div className="com-acoes__botoes">{acoes}</div>
    </div>
  )
}

export function Selo({ children, tipo }: { children: ReactNode; tipo?: 'destaque' | 'fiscal' }) {
  return <span className={tipo ? `selo selo--${tipo}` : 'selo'}>{children}</span>
}

type AcoesProps = {
  oQue: string
  aoEditar?: () => void
  aoExcluir: () => Promise<void>
  /** Mais um botão, próprio de cada aba. */
  extra?: { rotulo: string; aoClicar: () => Promise<void> }
}

/** Editar e excluir. Excluir sempre pede confirmação. */
export function AcoesItem({ oQue, aoEditar, aoExcluir, extra }: AcoesProps) {
  const [confirmando, setConfirmando] = useState(false)
  const [desistiu, setDesistiu] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  /** Mostra o erro aqui mesmo se a gravação falhar. */
  async function tentar(acao: () => Promise<void>) {
    // Se o cartão sumir ou mudar de lugar, o teclado continua por perto.
    const cartao = ref.current?.closest('.com-acoes') ?? ref.current?.closest('.item, .modelo')
    const vizinho = cartao?.nextElementSibling ?? cartao?.previousElementSibling
    setErro(null)
    setConfirmando(false)
    try {
      await acao()
      devolverFoco([cartao, vizinho])
    } catch (e) {
      setErro(`Não deu certo. ${explicarErro(e)}`)
    }
  }

  if (confirmando) {
    return (
      <div ref={ref} className="acoes" role="group" aria-label={`Confirmar exclusão de ${oQue}`}>
        <span>Excluir de vez?</span>
        <button
          type="button"
          className="botao botao--perigo"
          onClick={() => void tentar(aoExcluir)}
        >
          Sim, excluir
        </button>
        <button
          type="button"
          className="botao"
          autoFocus
          onClick={() => {
            setConfirmando(false)
            setDesistiu(true)
          }}
        >
          Não
        </button>
      </div>
    )
  }

  return (
    <div ref={ref} className="acoes">
      {aoEditar && (
        <button type="button" className="botao" onClick={aoEditar}>
          Editar<span className="so-leitor"> {oQue}</span>
        </button>
      )}
      {extra && (
        <button type="button" className="botao" onClick={() => void tentar(extra.aoClicar)}>
          {extra.rotulo}
          <span className="so-leitor"> {oQue}</span>
        </button>
      )}
      <button
        type="button"
        className="botao"
        autoFocus={desistiu}
        onClick={() => setConfirmando(true)}
      >
        Excluir<span className="so-leitor"> {oQue}</span>
      </button>
      {erro && (
        <p className="campo__erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}

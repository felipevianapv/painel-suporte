import { useId } from 'react'

type CampoTextoProps = {
  id?: string
  rotulo: string
  valor: string
  aoMudar: (valor: string) => void
  /** Mais de uma linha vira uma caixa grande. */
  linhas?: number
  ajuda?: string
  erro?: string
  sugestoes?: string[]
}

export function CampoTexto({
  id: idFixo,
  rotulo,
  valor,
  aoMudar,
  linhas = 1,
  ajuda,
  erro,
  sugestoes,
}: CampoTextoProps) {
  const idGerado = useId()
  const id = idFixo ?? idGerado
  const nota = erro ?? ajuda
  const comuns = {
    id,
    value: valor,
    'aria-invalid': Boolean(erro),
    'aria-describedby': nota ? `${id}-nota` : undefined,
  }

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {linhas > 1 ? (
        <textarea {...comuns} rows={linhas} onChange={(e) => aoMudar(e.target.value)} />
      ) : (
        <input
          {...comuns}
          list={sugestoes ? `${id}-lista` : undefined}
          onChange={(e) => aoMudar(e.target.value)}
        />
      )}
      {sugestoes && (
        <datalist id={`${id}-lista`}>
          {sugestoes.map((sugestao) => (
            <option key={sugestao} value={sugestao} />
          ))}
        </datalist>
      )}
      {nota && (
        <p id={`${id}-nota`} className={erro ? 'campo__erro' : 'apagado'}>
          {nota}
        </p>
      )}
    </div>
  )
}

type MarcarProps = { rotulo: string; marcado: boolean; aoMudar: (marcado: boolean) => void }

export function Marcar({ rotulo, marcado, aoMudar }: MarcarProps) {
  return (
    <label className="opcao">
      <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} />
      {rotulo}
    </label>
  )
}

type BuscaProps = { rotulo: string; valor: string; aoMudar: (valor: string) => void }

export function CampoBusca({ rotulo, valor, aoMudar }: BuscaProps) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} type="search" value={valor} onChange={(e) => aoMudar(e.target.value)} />
    </div>
  )
}

type ChipsProps<T extends string> = {
  /** Diz para que serve o grupo, para leitores de tela. */
  rotulo: string
  opcoes: readonly { valor: T; rotulo: string; quantos?: number }[]
  /** null = nenhum escolhido. */
  atual: T | null
  aoMudar: (valor: T) => void
}

/** Botões pequenos em linha, com um escolhido: filtros e sub-abas. */
export function Chips<T extends string>({ rotulo, opcoes, atual, aoMudar }: ChipsProps<T>) {
  return (
    <div className="chips" role="group" aria-label={rotulo}>
      {opcoes.map((opcao) => (
        <button
          key={opcao.valor}
          type="button"
          className="botao chip"
          aria-pressed={opcao.valor === atual}
          onClick={() => aoMudar(opcao.valor)}
        >
          {opcao.rotulo}
          {opcao.quantos !== undefined && <span className="chip__quantos">{opcao.quantos}</span>}
        </button>
      ))}
    </div>
  )
}

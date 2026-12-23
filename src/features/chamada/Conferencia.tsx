import { useState } from 'react'
import type { CamposPadrao } from '../../lib/conteudo.ts'

const CAMPOS: { chave: keyof CamposPadrao; nome: string; sugestoes: string[] }[] = [
  { chave: 'status', nome: 'Status', sugestoes: ['SUPORTE - FINALIZADO', 'SUPORTE - FILA'] },
  { chave: 'tipo_chamada', nome: 'Tipo Chamada', sugestoes: ['DUVIDA', 'AJUSTE'] },
  { chave: 'tipo_atendimento', nome: 'Tipo Atendimento', sugestoes: ['ACESSO REMOTO'] },
  { chave: 'processo', nome: 'Processo', sugestoes: ['100%'] },
]

/** Lista para conferir os campos da tela Chamadas, um por um. */
export function Conferencia({ padrao }: { padrao: CamposPadrao }) {
  const [alterados, setAlterados] = useState<Partial<CamposPadrao>>({})
  const [conferidos, setConferidos] = useState<ReadonlySet<keyof CamposPadrao>>(new Set())

  function alternar(chave: keyof CamposPadrao) {
    const novos = new Set(conferidos)
    if (!novos.delete(chave)) novos.add(chave)
    setConferidos(novos)
  }

  return (
    <section className="cartao" aria-labelledby="conferencia-titulo">
      <h2 id="conferencia-titulo">Conferir na tela Chamadas</h2>
      <p className="apagado">
        Marque o que já conferiu. Atualização pendente usa SUPORTE - FILA e tipo AJUSTE.
      </p>
      <ul className="conferencia">
        {CAMPOS.map(({ chave, nome, sugestoes }) => (
          <li key={chave}>
            <label className="opcao">
              <input
                type="checkbox"
                checked={conferidos.has(chave)}
                onChange={() => alternar(chave)}
              />
              {nome}
            </label>
            <input
              aria-label={`Valor de ${nome}`}
              list={`sugestoes-${chave}`}
              value={alterados[chave] ?? padrao[chave]}
              onChange={(e) => setAlterados({ ...alterados, [chave]: e.target.value })}
            />
            <datalist id={`sugestoes-${chave}`}>
              {sugestoes.map((valor) => (
                <option key={valor} value={valor} />
              ))}
            </datalist>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="botao botao--curto"
        onClick={() => {
          setAlterados({})
          setConferidos(new Set())
        }}
      >
        Voltar ao padrão
      </button>
    </section>
  )
}

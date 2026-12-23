import { useState } from 'react'
import { CampoBusca, Chips } from '../../components/Campos.tsx'
import { NadaEncontrado } from '../../components/TelaVazia.tsx'
import { useDestaque } from '../../components/useDestaque.ts'
import { useEstadoBanco } from '../../db/estado.ts'
import type { Referencia } from '../../db/tipos.ts'
import { buscaNormalizada } from '../../lib/buscaNormalizada.ts'
import { lerLinkDeReferencia, type TabelaReferencia } from './linkReferencia.ts'

type Tabela = { nome: string; colunas: string[]; linhas: string[][] }

function montarTabelas(referencia: Partial<Referencia>): Record<TabelaReferencia, Tabela> {
  const { telas = [], funcoes = [], pdv_codigos = [], glossario = [] } = referencia
  return {
    telas: {
      nome: 'Telas (F1)',
      colunas: ['Código', 'Nome', 'Tipo', 'Observação'],
      linhas: telas.map((t) => [t.codigo, t.nome, t.tipo, t.obs]),
    },
    funcoes: {
      nome: 'Funções',
      colunas: ['Código', 'Nome', 'Tela', 'Observação'],
      linhas: funcoes.map((f) => [f.codigo, f.nome, f.tela, f.obs]),
    },
    pdv: {
      nome: 'Códigos do PDV',
      colunas: ['Código', 'Função'],
      linhas: pdv_codigos.map((c) => [c.codigo, c.funcao]),
    },
    glossario: {
      nome: 'Glossário',
      colunas: ['Termo', 'Definição'],
      linhas: glossario.map((g) => [g.termo, g.definicao]),
    },
  }
}

/** `abrirEm` é o item do endereço. Só interessa se apontar para uma tabela. */
export function ReferenciaRapida({ abrirEm }: { abrirEm: string | null }) {
  const { referencia } = useEstadoBanco()
  const alvo = lerLinkDeReferencia(abrirEm)
  const [aba, setAba] = useState<TabelaReferencia>(alvo?.tabela ?? 'telas')
  // Cada tabela lembra a própria busca.
  const [buscas, setBuscas] = useState<Partial<Record<TabelaReferencia, string>>>(
    alvo ? { [alvo.tabela]: alvo.busca } : {},
  )
  const tabelas = montarTabelas(referencia)
  const nomes = Object.keys(tabelas) as TabelaReferencia[]
  const temConteudo = nomes.some((nome) => tabelas[nome].linhas.length > 0)
  const ref = useDestaque<HTMLDetailsElement>(alvo !== null && temConteudo)
  if (!temConteudo) return null

  const { nome, colunas, linhas } = tabelas[aba]
  const busca = buscas[aba] ?? ''
  const visiveis = buscaNormalizada(linhas, busca, (linha) => linha)

  return (
    <details ref={ref} className="cartao cartao--petroleo item">
      <summary className="item__resumo">
        <h2>Referência rápida</h2>
        <span className="apagado">telas, funções, códigos do PDV e glossário</span>
      </summary>
      <div className="item__corpo">
        <Chips
          rotulo="Tabela"
          opcoes={nomes.map((valor) => ({
            valor,
            rotulo: tabelas[valor].nome,
            quantos: tabelas[valor].linhas.length,
          }))}
          atual={aba}
          aoMudar={setAba}
        />
        {aba === 'telas' && referencia.telas_nao_mexer && (
          <p className="aviso texto">{referencia.telas_nao_mexer}</p>
        )}
        {aba === 'pdv' && (referencia.pdv_observacoes ?? []).length > 0 && (
          <ul className="lista">
            {referencia.pdv_observacoes?.map((obs) => <li key={obs}>{obs}</li>)}
          </ul>
        )}
        <CampoBusca
          rotulo={`Buscar em ${nome}`}
          valor={busca}
          aoMudar={(texto) => setBuscas({ ...buscas, [aba]: texto })}
        />
        {visiveis.length === 0 ? (
          <NadaEncontrado />
        ) : (
          <div className="rolagem" tabIndex={0} role="region" aria-label={nome}>
            <table className="tabela" aria-label={nome}>
              <thead>
                <tr>
                  {colunas.map((coluna) => (
                    <th key={coluna} scope="col">
                      {coluna}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visiveis.map((linha, i) => (
                  <tr key={i}>
                    {linha.map((celula, j) => (
                      <td key={j} className={j === 0 ? 'tabela__codigo' : undefined}>
                        {celula}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </details>
  )
}

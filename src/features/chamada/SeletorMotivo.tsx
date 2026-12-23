import type { ConteudoChamada, NoMotivo } from '../../lib/conteudo.ts'
import { Opcoes } from '../../components/Opcoes.tsx'
import {
  MOTIVO_FISCAL,
  MOTIVO_FISCAL_SPED,
  MOTIVO_SPED,
  semObservacao,
} from '../../lib/montarChamada.ts'

type Props = {
  motivo: string
  fiscal: boolean
  conteudo: ConteudoChamada | null
  erro?: string
  aoEscolher: (motivo: string) => void
  aoDigitar: (motivo: string) => void
}

export function SeletorMotivo({ motivo, fiscal, conteudo, erro, aoEscolher, aoDigitar }: Props) {
  const atalhos = [
    ...(conteudo?.atalhos_motivo ?? []),
    { situacao: 'Só o arquivo do SPED (não é fiscal)', motivo: MOTIVO_SPED },
  ]

  return (
    <section className="cartao cartao--roxo" aria-labelledby="motivo-titulo">
      <h2 id="motivo-titulo">Motivo</h2>

      <div className="campo">
        <label htmlFor="motivo">Caminho escolhido</label>
        <input
          id="motivo"
          value={motivo}
          readOnly={fiscal}
          aria-invalid={Boolean(erro)}
          aria-describedby="motivo-ajuda"
          onChange={(e) => aoDigitar(e.target.value)}
        />
        <p id="motivo-ajuda" className={erro ? 'campo__erro' : 'apagado'}>
          {erro ??
            (fiscal
              ? 'Chamada fiscal não passa daqui. Para escolher outro motivo, desmarque "É fiscal".'
              : 'Escolha abaixo ou digite.')}
        </p>
      </div>

      {fiscal && (
        <Opcoes
          titulo="Qual é o problema fiscal?"
          opcoes={[
            { valor: MOTIVO_FISCAL, rotulo: 'Rejeição, nota ou outro' },
            { valor: MOTIVO_FISCAL_SPED, rotulo: 'Problema fiscal no SPED' },
          ]}
          escolhida={motivo}
          aoEscolher={aoEscolher}
        />
      )}

      {!fiscal && (
        <>
          <div className="campo">
            <h3>Atalhos</h3>
            <ul className="escolhas">
              {atalhos.map((atalho) => (
                <li key={atalho.situacao}>
                  <button
                    type="button"
                    className="escolha"
                    onClick={() => aoEscolher(atalho.motivo)}
                  >
                    {atalho.situacao}
                    <span className="apagado">{atalho.motivo}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {conteudo ? (
            <details className="arvore">
              <summary>Árvore de motivos</summary>
              <Ramo nos={conteudo.arvore_motivo} caminho={[]} aoEscolher={aoEscolher} />
            </details>
          ) : (
            <p className="apagado">
              A árvore de motivos e os outros atalhos aparecem depois de importar o conteúdo.
            </p>
          )}
        </>
      )}
    </section>
  )
}

type RamoProps = {
  nos: NoMotivo[]
  caminho: string[]
  aoEscolher: (motivo: string) => void
}

function Ramo({ nos, caminho, aoEscolher }: RamoProps) {
  return (
    <ul className="arvore__ramo">
      {nos.map((no) => {
        const { nome, filhos } = typeof no === 'string' ? { nome: no, filhos: [] } : no
        // Motivos começam com número ("09 FISCAIS"). Sem número é só um
        // título para agrupar: não dá para escolher nem entra no caminho.
        const ehTitulo = !/^\d/.test(nome)
        const caminhoDoNo = ehTitulo ? caminho : [...caminho, semObservacao(nome)]
        const texto = caminhoDoNo.join(' > ')
        // Dentro de FISCAIS só dá para escolher o SPED com problema fiscal.
        const bloqueado =
          caminho.some((parte) => parte.includes('FISCAIS')) && texto !== MOTIVO_FISCAL_SPED

        return (
          <li key={nome}>
            {ehTitulo ? (
              <p className="apagado">{nome}</p>
            ) : (
              <button
                type="button"
                className="arvore__no"
                disabled={bloqueado}
                onClick={() => aoEscolher(texto)}
              >
                {nome}
              </button>
            )}
            {filhos.length > 0 && (
              <Ramo nos={filhos} caminho={caminhoDoNo} aoEscolher={aoEscolher} />
            )}
          </li>
        )
      })}
    </ul>
  )
}

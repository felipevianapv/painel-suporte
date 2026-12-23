import type { CSSProperties } from 'react'
import { ABAS, type AbaId } from '../../abas.ts'
import { TEXTO_FISCAL } from '../../components/AvisoFiscal.tsx'
import { Icone } from '../../components/Icone.tsx'
import { TelaVazia } from '../../components/TelaVazia.tsx'
import { type EstadoBanco, useEstadoBanco } from '../../db/estado.ts'
import { useConteudo } from '../../lib/conteudo.ts'
import { useFeriado } from '../../lib/feriado.ts'
import { useAgora } from '../../lib/relogio.ts'
import { linkDaAba } from '../../lib/rota.ts'
import { HORARIOS_PADRAO, statusAgora } from '../../lib/statusAgora.ts'
import { FaixaStatus } from '../plantao/FaixaStatus.tsx'
import { BuscaGlobal } from './BuscaGlobal.tsx'

type Contagem = { quantos: number; um: string; varios: string }

/** O que contar em cada aba. As outras aparecem sem número. */
function contagemDe(aba: AbaId, { contagens }: EstadoBanco): Contagem | null {
  switch (aba) {
    case 'links':
      return { quantos: contagens.links, um: 'link', varios: 'links' }
    case 'cola':
      return { quantos: contagens.cola, um: 'item', varios: 'itens' }
    case 'rejeicoes':
      return { quantos: contagens.rejeicoes, um: 'rejeição', varios: 'rejeições' }
    case 'chamada':
      return { quantos: contagens.chamadasModelos, um: 'modelo salvo', varios: 'modelos salvos' }
    case 'whatsapp':
      return { quantos: contagens.whatsapp, um: 'mensagem', varios: 'mensagens' }
    case 'anotacoes':
      return { quantos: contagens.anotacoes, um: 'anotação', varios: 'anotações' }
    default:
      return null
  }
}

const SEM_NUMERO: Partial<Record<AbaId, string>> = {
  plantao: 'horários e avaliador de pedido',
  backup: 'importar e exportar',
}

type Props = { busca: string; aoBuscar: (termo: string) => void }

export function AbaInicio({ busca, aoBuscar }: Props) {
  const banco = useEstadoBanco()
  const { chamada, plantao } = useConteudo()
  const agora = useAgora()
  const feriado = useFeriado(agora)
  const regras = chamada?.regras ?? []

  return (
    <div className="pilha">
      <FaixaStatus status={statusAgora(agora, feriado, plantao ?? HORARIOS_PADRAO)} />
      {banco.vazio ? <TelaVazia /> : <BuscaGlobal termo={busca} aoMudar={aoBuscar} />}

      <nav aria-label="Atalhos para as abas">
        <ul className="atalhos">
          {ABAS.filter((aba) => aba.id !== 'inicio').map(({ id, nome }) => {
            const contagem = contagemDe(id, banco)
            return (
              <li key={id} data-aba={id}>
                <a className="cartao atalho" href={linkDaAba(id)}>
                  <Icone nome={id} />
                  <strong>{nome}</strong>
                  <span className="apagado">
                    {contagem ? <Contador {...contagem} /> : SEM_NUMERO[id]}
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      {regras.length > 0 && (
        <section className="cartao cartao--roxo" aria-labelledby="regras-inicio-titulo">
          <h2 id="regras-inicio-titulo">Regras que eu não posso esquecer</h2>
          <p className="aviso">{TEXTO_FISCAL}</p>
          <ul className="lista">
            {regras.map((regra) => (
              <li key={regra}>{regra}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** O número que sobe até o total é desenhado pelo CSS. O leitor de tela recebe
    o total de uma vez. */
function Contador({ quantos, um, varios }: Contagem) {
  return (
    <>
      <span
        className="contador"
        aria-hidden="true"
        style={{ '--total': quantos } as CSSProperties}
      />
      <span className="so-leitor">{quantos}</span> {quantos === 1 ? um : varios}
    </>
  )
}

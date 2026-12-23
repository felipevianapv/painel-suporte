import type { ReactNode } from 'react'
import type { Status } from '../../lib/statusAgora.ts'
import { NOME_SITUACAO, quandoMuda } from './textos.ts'

/** Situação do atendimento agora. Aparece no Início e no Plantão. */
export function FaixaStatus({ status, children }: { status: Status; children?: ReactNode }) {
  const { situacao, proximaMudanca } = status
  return (
    <section className={`cartao status status--${situacao}`} aria-label="Atendimento agora">
      <p className="apagado">Agora</p>
      <p className="status__nome">{NOME_SITUACAO[situacao]}</p>
      {proximaMudanca && (
        <p>
          Próxima mudança {quandoMuda(proximaMudanca)}: {NOME_SITUACAO[proximaMudanca.situacao]}
        </p>
      )}
      {children}
    </section>
  )
}

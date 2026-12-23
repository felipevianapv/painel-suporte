import type { Momento, Situacao } from '../../lib/statusAgora.ts'

export const NOME_SITUACAO: Record<Situacao, string> = {
  expediente: 'Expediente normal',
  plantao: 'Plantão (só emergência)',
  fora: 'Fora do expediente e do plantão',
}

/** Na ordem do Date do JavaScript: 0 = domingo. */
export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/** 480 vira "08:00". */
export function horaCheia(minuto: number): string {
  const h = String(Math.floor(minuto / 60)).padStart(2, '0')
  const m = String(minuto % 60).padStart(2, '0')
  return `${h}:${m}`
}

/** 480 vira "8h" e 450 vira "7h30", como se escreve no WhatsApp. */
function horaFalada(minuto: number): string {
  const resto = minuto % 60
  return `${Math.floor(minuto / 60)}h${resto ? String(resto).padStart(2, '0') : ''}`
}

/** "às 14h", "amanhã às 8h" ou "na segunda às 8h". */
function quandoFalado({ emDias, diaSemana, minuto }: Momento): string {
  const hora = `às ${horaFalada(minuto)}`
  if (emDias === 0) return hora
  if (emDias === 1) return `amanhã ${hora}`
  const artigo = diaSemana === 0 || diaSemana === 6 ? 'no' : 'na'
  return `${artigo} ${DIAS[diaSemana]} ${hora}`
}

/** "às 14:00", "amanhã às 07:00"... para a tela. */
export function quandoMuda({ emDias, diaSemana, minuto }: Momento): string {
  const hora = `às ${horaCheia(minuto)}`
  if (emDias === 0) return hora
  return `${emDias === 1 ? 'amanhã' : DIAS[diaSemana]} ${hora}`
}

/** Mensagem para o cliente cujo pedido não entra no plantão. */
export function mensagemNaoEntra(situacao: Situacao, abertura: Momento): string {
  const quando = quandoFalado(abertura)
  if (situacao === 'fora') {
    return `oi, tudo bem? agora a gente tá fora do horário de atendimento, me chama ${quando} que a gente vê isso`
  }
  // Se o expediente ainda abre hoje, "hoje é só plantão" seria mentira.
  const periodo = abertura.emDias === 0 ? 'agora' : 'hoje'
  return `oi, tudo bem? ${periodo} é só plantão pra sistema parado, me chama ${quando} que a gente vê isso`
}

import type { ConteudoPlantao } from './conteudo.ts'
import { FUSO_CUIABA } from './relogio.ts'

export type Situacao = 'expediente' | 'plantao' | 'fora'

/** Um pedaço do dia, em minutos desde a meia-noite (08:00 = 480). */
export type Faixa = { inicio: number; fim: number; situacao: 'expediente' | 'plantao' }

/** Um momento futuro, contado a partir de hoje. */
export type Momento = {
  emDias: number
  /** 0 = domingo ... 6 = sábado */
  diaSemana: number
  minuto: number
  situacao: Situacao
}

export type Status = {
  situacao: Situacao
  diaSemana: number
  proximaMudanca: Momento | null
  proximoExpediente: Momento | null
}

export type HorariosAtendimento = Pick<ConteudoPlantao, 'expediente' | 'plantao'>

/** Usados enquanto o conteúdo não foi importado. */
export const HORARIOS_PADRAO: HorariosAtendimento = {
  expediente: {
    seg_sex: [
      ['08:00', '12:00'],
      ['14:00', '18:00'],
    ],
    sab: [['08:00', '12:00']],
  },
  plantao: {
    seg_sex: [
      ['07:00', '08:00'],
      ['12:00', '14:00'],
      ['18:00', '20:00'],
    ],
    sab: [['07:00', '20:00']],
    dom_feriado: [['07:00', '12:00']],
  },
}

const DOMINGO = 0
const SABADO = 6
const DIAS_NA_SEMANA = 7

function paraMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

/**
 * Horários de um dia, em ordem e sem sobreposição.
 *
 * Quando expediente e plantão se cruzam, vale o PLANTÃO. Só acontece no
 * sábado: a tabela diz expediente 8h-12h, mas a regra de trabalho é "sábado
 * é só plantão". Para inverter, basta trocar a ordem dentro de situacaoEm.
 */
export function faixasDoDia(
  diaSemana: number,
  feriado: boolean,
  horarios: HorariosAtendimento = HORARIOS_PADRAO,
): Faixa[] {
  const { expediente, plantao } = horarios
  const domingoOuFeriado = feriado || diaSemana === DOMINGO
  const tipo = diaSemana === SABADO ? 'sab' : 'seg_sex'

  const emMinutos = (lista: [string, string][]) =>
    lista.map(([inicio, fim]) => [paraMinutos(inicio), paraMinutos(fim)])
  const dePlantao = emMinutos(domingoOuFeriado ? plantao.dom_feriado : plantao[tipo])
  const deExpediente = emMinutos(domingoOuFeriado ? [] : expediente[tipo])

  function situacaoEm(minuto: number): Situacao {
    // O início faz parte do horário e o fim não: 12:00 já não é "8h às 12h".
    const dentro = ([inicio, fim]: number[]) => minuto >= inicio && minuto < fim
    if (dePlantao.some(dentro)) return 'plantao'
    if (deExpediente.some(dentro)) return 'expediente'
    return 'fora'
  }

  // Entre dois limites vizinhos a situação não muda, então basta olhar o início.
  const limites = [...new Set([...dePlantao, ...deExpediente].flat())].sort((a, b) => a - b)
  const faixas: Faixa[] = []
  for (let i = 0; i < limites.length - 1; i++) {
    const [inicio, fim] = [limites[i], limites[i + 1]]
    const situacao = situacaoEm(inicio)
    if (situacao === 'fora') continue

    const anterior = faixas.at(-1)
    if (anterior?.situacao === situacao && anterior.fim === inicio) anterior.fim = fim
    else faixas.push({ inicio, fim, situacao })
  }
  return faixas
}

const formatoPartes = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO_CUIABA,
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const DIAS_EM_INGLES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Dia da semana e minuto do dia em Cuiabá, não no fuso do computador. */
function emCuiaba(data: Date): { diaSemana: number; minuto: number } {
  const partes = formatoPartes.formatToParts(data)
  const pegar = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value ?? ''
  return {
    diaSemana: DIAS_EM_INGLES.indexOf(pegar('weekday')),
    minuto: Number(pegar('hour')) * 60 + Number(pegar('minute')),
  }
}

/**
 * Situação do atendimento em um momento. `feriado` vale só para o dia de
 * `data`; os dias seguintes são contados como dias comuns.
 */
export function statusAgora(
  data: Date,
  feriado: boolean,
  horarios: HorariosAtendimento = HORARIOS_PADRAO,
): Status {
  const { diaSemana, minuto } = emCuiaba(data)

  function situacaoNoDia(faixas: Faixa[], quando: number): Situacao {
    return faixas.find((f) => quando >= f.inicio && quando < f.fim)?.situacao ?? 'fora'
  }
  const situacao = situacaoNoDia(faixasDoDia(diaSemana, feriado, horarios), minuto)

  // Percorre os próximos inícios e fins de horário, até uma semana à frente.
  let proximaMudanca: Momento | null = null
  let proximoExpediente: Momento | null = null
  for (let emDias = 0; emDias <= DIAS_NA_SEMANA; emDias++) {
    const dia = (diaSemana + emDias) % DIAS_NA_SEMANA
    const faixas = faixasDoDia(dia, feriado && emDias === 0, horarios)

    for (const limite of faixas.flatMap((f) => [f.inicio, f.fim])) {
      if (emDias === 0 && limite <= minuto) continue
      const momento: Momento = {
        emDias,
        diaSemana: dia,
        minuto: limite,
        situacao: situacaoNoDia(faixas, limite),
      }
      if (momento.situacao !== situacao) proximaMudanca ??= momento
      if (momento.situacao === 'expediente') proximoExpediente ??= momento
    }
  }

  return { situacao, diaSemana, proximaMudanca, proximoExpediente }
}

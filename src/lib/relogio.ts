import { useEffect, useState } from 'react'

export const FUSO_CUIABA = 'America/Cuiaba'

const formatoData = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_CUIABA,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const formatoDataCurta = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_CUIABA,
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
})

const formatoHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_CUIABA,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function dataEmCuiaba(data: Date): string {
  return formatoData.format(data)
}

/** Versão para telas estreitas, ex.: "ter., 22/12". */
export function dataCurtaEmCuiaba(data: Date): string {
  return formatoDataCurta.format(data)
}

export function horaEmCuiaba(data: Date): string {
  return formatoHora.format(data)
}

const UM_MINUTO = 60_000

/** Devolve o momento atual e atualiza a tela na virada de cada minuto. */
export function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date())

  useEffect(() => {
    let timer: number

    function atualizar() {
      window.clearTimeout(timer)
      setAgora(new Date())
      // Espera só o que falta para o próximo minuto, senão o relógio
      // poderia ficar até 59 segundos atrasado.
      timer = window.setTimeout(atualizar, UM_MINUTO - (Date.now() % UM_MINUTO))
    }

    // O navegador atrasa timers de abas escondidas e do computador
    // suspenso. Ao voltar para a página, acerta o relógio na hora.
    function aoVoltar() {
      if (document.visibilityState === 'visible') atualizar()
    }

    timer = window.setTimeout(atualizar, UM_MINUTO - (Date.now() % UM_MINUTO))
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [])

  return agora
}

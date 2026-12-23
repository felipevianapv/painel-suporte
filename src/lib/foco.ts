/** Tempo para o React desenhar a tela nova. Curto demais para alguém notar. */
const ESPERA_DESENHAR_MS = 50

const PODE_TER_FOCO = 'summary, button:not(:disabled), a[href], input, textarea, [tabindex]'

/**
 * Quando o botão ou formulário que tinha o foco some da tela, o teclado
 * voltaria para o começo da página. Aqui o foco vai para o primeiro destino
 * que ainda existe (elemento ou id) e, sem nenhum, para o título da aba.
 */
export function devolverFoco(destinos: (Element | string | null | undefined)[]): void {
  window.setTimeout(() => {
    const atual = document.activeElement
    const perdeu = !atual || atual === document.body || atual.matches(':disabled')
    if (!perdeu) return
    for (const destino of [...destinos, document.querySelector('h1')]) {
      const lugar = typeof destino === 'string' ? document.getElementById(destino) : destino
      if (!lugar?.isConnected) continue
      const alvo = lugar.matches(PODE_TER_FOCO) ? lugar : lugar.querySelector(PODE_TER_FOCO)
      if (!(alvo instanceof HTMLElement)) continue
      alvo.focus({ preventScroll: true })
      alvo.scrollIntoView({ block: 'nearest' })
      return
    }
  }, ESPERA_DESENHAR_MS)
}

/** Id do cartão de um item na página. */
export function idDoCartao(id: string): string {
  return `item-${id}`
}

import { type RefObject, useEffect, useRef } from 'react'

/** Quando o item vem da busca global, abre o cartão e rola até ele. */
export function useDestaque<T extends HTMLElement>(destacado: boolean): RefObject<T | null> {
  const ref = useRef<T>(null)

  useEffect(() => {
    const alvo = ref.current
    if (!destacado || !alvo) return
    if (alvo instanceof HTMLDetailsElement) alvo.open = true
    alvo.scrollIntoView({ block: 'start' })
    const comFoco = alvo.querySelector('summary') ?? alvo
    comFoco.focus({ preventScroll: true })
  }, [destacado])

  return ref
}

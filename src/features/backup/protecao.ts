import { useSyncExternalStore } from 'react'

// Por padrão o navegador pode apagar dados de sites quando o disco enche.
// O "persist" pede para ele não fazer isso com o painel. Quem decide é o
// navegador: alguns perguntam, outros aceitam ou recusam em silêncio.

export type Protecao = 'verificando' | 'protegido' | 'sem-protecao' | 'indisponivel'

let atual: Protecao = 'verificando'
const ouvintes = new Set<() => void>()

function publicar(nova: Protecao) {
  atual = nova
  ouvintes.forEach((avisar) => avisar())
}

// Fora de https ou localhost, navigator.storage não existe, mesmo que o
// TypeScript diga que sim.
const armazenamento = navigator.storage as StorageManager | undefined

export async function verificarProtecao(): Promise<void> {
  try {
    if (!armazenamento) publicar('indisponivel')
    else publicar((await armazenamento.persisted()) ? 'protegido' : 'sem-protecao')
  } catch {
    publicar('indisponivel')
  }
}

export async function pedirProtecao(): Promise<void> {
  try {
    if (atual !== 'protegido' && armazenamento) await armazenamento.persist()
  } catch {
    // A verificação abaixo mostra a situação real.
  }
  await verificarProtecao()
}

export async function estimarEspaco(): Promise<{ usado: number; total: number } | null> {
  try {
    const { usage, quota } = (await armazenamento?.estimate()) ?? {}
    return usage === undefined || quota === undefined ? null : { usado: usage, total: quota }
  } catch {
    return null
  }
}

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar)
  return () => ouvintes.delete(avisar)
}

export function useProtecao(): Protecao {
  return useSyncExternalStore(assinar, () => atual)
}

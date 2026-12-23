import { useSyncExternalStore } from 'react'
import { ehAbaId, type AbaId } from '../abas.ts'

// A aba atual mora no endereço, depois do "#" (ex.: "#/cola"). Um item
// específico vem depois da aba (ex.: "#/cola/<id do item>").
// O navegador nunca envia essa parte ao servidor, por isso recarregar
// a página não dá erro 404 no GitHub Pages.

const CHAVE_ULTIMA_ABA = 'painel-suporte:ultima-aba'
const ABA_PADRAO: AbaId = 'inicio'

export function linkDaAba(id: AbaId, item?: string): string {
  return item ? `#/${id}/${encodeURIComponent(item)}` : `#/${id}`
}

function lerAbaDaUrl(): AbaId | null {
  const [texto] = window.location.hash.replace(/^#\/?/, '').split('/')
  return ehAbaId(texto) ? texto : null
}

function lerItemDaUrl(): string | null {
  const [, item] = window.location.hash.replace(/^#\/?/, '').split('/')
  try {
    return item ? decodeURIComponent(item) : null
  } catch {
    return null // endereço digitado errado
  }
}

// O navegador pode bloquear o localStorage. Se isso acontecer, o app só
// deixa de lembrar a última aba; o resto continua funcionando.
function lerUltimaAba(): AbaId | null {
  try {
    const texto = localStorage.getItem(CHAVE_ULTIMA_ABA) ?? ''
    return ehAbaId(texto) ? texto : null
  } catch {
    return null
  }
}

export function guardarUltimaAba(id: AbaId): void {
  try {
    localStorage.setItem(CHAVE_ULTIMA_ABA, id)
  } catch {
    // Sem permissão para gravar: não há nada a fazer.
  }
}

/** Se o endereço não diz qual é a aba, abre a última usada. */
export function iniciarRota(): void {
  if (lerAbaDaUrl() === null) {
    const id = lerUltimaAba() ?? ABA_PADRAO
    window.history.replaceState(null, '', linkDaAba(id))
  }
}

function assinar(avisar: () => void): () => void {
  window.addEventListener('hashchange', avisar)
  return () => window.removeEventListener('hashchange', avisar)
}

/** Devolve a aba atual e redesenha a tela quando o endereço muda. */
export function useAbaAtual(): AbaId {
  return useSyncExternalStore(assinar, () => lerAbaDaUrl() ?? ABA_PADRAO)
}

/** Item que o endereço manda abrir, ou null. */
export function useItemDaUrl(): string | null {
  return useSyncExternalStore(assinar, lerItemDaUrl)
}

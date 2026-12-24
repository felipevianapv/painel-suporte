// Cada endereço guarda os próprios dados. O backup leva escrito de onde saiu,
// para um não ser confundido com o outro.

const DO_COMPUTADOR = ['localhost', '127.0.0.1', '[::1]']

/** Endereço do painel aberto agora, sem a parte que muda de aba para aba. */
export function enderecoAtual(): string {
  return window.location.origin + window.location.pathname
}

/** Vai no nome do arquivo. */
export function lugarDe(endereco: string): 'localhost' | 'site' {
  return DO_COMPUTADOR.includes(new URL(endereco).hostname) ? 'localhost' : 'site'
}

/** "localhost:5173 (painel local)" ou "fulano.github.io/painel (site)". */
export function descreverEndereco(endereco: string): string {
  const { host, pathname } = new URL(endereco)
  return lugarDe(endereco) === 'localhost'
    ? `${host} (painel local)`
    : `${host}${pathname.replace(/\/$/, '')} (site)`
}

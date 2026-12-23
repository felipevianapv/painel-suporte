// Lista única das abas. O menu, as rotas e os títulos saem todos daqui.
// A ordem da lista é a ordem do menu.

export const ABAS = [
  { id: 'inicio', nome: 'Início' },
  { id: 'links', nome: 'Links' },
  { id: 'cola', nome: 'Cola Sol.NET' },
  { id: 'rejeicoes', nome: 'Rejeições fiscais' },
  { id: 'chamada', nome: 'Gerador de chamada' },
  { id: 'whatsapp', nome: 'Mensagens WhatsApp' },
  { id: 'plantao', nome: 'Plantão' },
  { id: 'anotacoes', nome: 'Anotações' },
  { id: 'backup', nome: 'Backup' },
] as const

export type Aba = (typeof ABAS)[number]
export type AbaId = Aba['id']

export function ehAbaId(texto: string): texto is AbaId {
  return ABAS.some((aba) => aba.id === texto)
}

export function buscarAba(id: AbaId): Aba {
  return ABAS.find((aba) => aba.id === id) ?? ABAS[0]
}

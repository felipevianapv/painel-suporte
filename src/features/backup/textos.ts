import type { Dados, NomeLista } from '../../db/tipos.ts'
import { plural } from '../../lib/formato.ts'

const NOMES: Record<NomeLista, [um: string, varios: string]> = {
  cola: ['item de cola', 'itens de cola'],
  rejeicoes: ['rejeição', 'rejeições'],
  mensagensSistema: ['mensagem do sistema', 'mensagens do sistema'],
  whatsapp: ['mensagem de WhatsApp', 'mensagens de WhatsApp'],
  links: ['link', 'links'],
  anotacoes: ['anotação', 'anotações'],
  chamadasModelos: ['modelo de chamada', 'modelos de chamada'],
}

/** "85 itens de cola", "9 rejeições"... pulando o que está zerado. */
export function descreverContagens(contagens: Record<NomeLista, number>, fotos: number): string[] {
  const listas = (Object.keys(NOMES) as NomeLista[])
    .filter((lista) => contagens[lista] > 0)
    .map((lista) => plural(contagens[lista], ...NOMES[lista]))
  return fotos > 0 ? [...listas, plural(fotos, 'foto', 'fotos')] : listas
}

const NOMES_REFERENCIA = {
  telas: ['tela', 'telas'],
  funcoes: ['função', 'funções'],
  pdv_codigos: ['código do PDV', 'códigos do PDV'],
  glossario: ['termo do glossário', 'termos do glossário'],
  casos: ['caso real', 'casos reais'],
} as const

export function descreverReferencia(referencia: Dados['referencia']): string[] {
  return referencia.flatMap(({ id, valor }) => {
    if (id === 'chamada') return ['regras e motivos da chamada']
    if (id === 'plantao') return ['horários e regras do plantão']
    if (id in NOMES_REFERENCIA && Array.isArray(valor) && valor.length > 0) {
      const [um, varios] = NOMES_REFERENCIA[id as keyof typeof NOMES_REFERENCIA]
      return [plural(valor.length, um, varios)]
    }
    return []
  })
}

export function tamanho(bytes: number): string {
  const mega = bytes / 1024 / 1024
  if (mega < 0.1) return 'menos de 0,1 MB'
  if (mega >= 1024) return `${(mega / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} GB`
  return `${mega.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
}

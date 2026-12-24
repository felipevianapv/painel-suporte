import type { EstadoBanco } from '../../db/estado.ts'
import {
  type ChaveReferencia,
  type Dados,
  type NomeLista,
  NOMES_LISTAS,
  type Referencia,
  type Secao,
  SECOES,
} from '../../db/tipos.ts'
import { contarReferencia } from '../../lib/mesclarReferencia.ts'

// Conta cada parte do painel sempre do mesmo jeito: na tela, no banco e no arquivo.

export const NOMES: Record<Secao, string> = {
  cola: 'Cola',
  telas: 'Telas',
  funcoes: 'Funções',
  pdv_codigos: 'Códigos do PDV',
  glossario: 'Glossário',
  casos: 'Casos reais',
  rejeicoes: 'Rejeições fiscais',
  mensagensSistema: 'Mensagens do sistema',
  whatsapp: 'Mensagens WhatsApp',
  chamada: 'Regras e motivos da chamada',
  plantao: 'Horários e regras do plantão',
  telas_nao_mexer: 'Aviso das telas',
  pdv_observacoes: 'Observações do PDV',
  links: 'Links',
  anotacoes: 'Anotações',
  chamadasModelos: 'Modelos de chamada',
  fotos: 'Fotos',
}

export type Contagens = Record<Secao, number>

export function ehLista(secao: Secao): secao is NomeLista {
  return (NOMES_LISTAS as readonly Secao[]).includes(secao)
}

function contar(
  listas: Record<NomeLista, number>,
  fotos: number,
  referencia: Partial<Referencia>,
): Contagens {
  function parte<K extends ChaveReferencia>(chave: K): number {
    const valor = referencia[chave]
    return valor === undefined ? 0 : contarReferencia(chave, valor)
  }
  const quantos = (secao: Secao) => {
    if (secao === 'fotos') return fotos
    return ehLista(secao) ? listas[secao] : parte(secao)
  }
  return Object.fromEntries(SECOES.map((secao) => [secao, quantos(secao)])) as Contagens
}

/** O que está no banco ou em um arquivo já lido. */
export function contarDados(dados: Dados): Contagens {
  return contar(
    Object.fromEntries(NOMES_LISTAS.map((lista) => [lista, dados[lista].length])) as Record<
      NomeLista,
      number
    >,
    dados.fotos.length,
    Object.fromEntries(dados.referencia.map(({ id, valor }) => [id, valor])),
  )
}

/** O que a tela está mostrando. */
export function contarTela({ contagens, fotos, referencia }: EstadoBanco): Contagens {
  return contar(contagens, fotos, referencia)
}

export function secoesDiferentes(a: Contagens, b: Contagens): Secao[] {
  return SECOES.filter((secao) => a[secao] !== b[secao])
}

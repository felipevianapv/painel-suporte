import {
  type ChaveReferencia,
  type Dados,
  type NomeLista,
  NOMES_LISTAS,
  type Secao,
  SECOES,
} from '../../db/tipos.ts'
import { plural } from '../../lib/formato.ts'
import type { ArquivoLido, SituacaoSecao } from '../../lib/lerArquivo.ts'
import { completarIds, mesclarConteudo } from '../../lib/mesclarConteudo.ts'
import { contarReferencia } from '../../lib/mesclarReferencia.ts'
import type { ResumoMescla } from '../../lib/parear.ts'

// O que vai acontecer com cada parte ANTES de gravar. Usa a mesma função que
// grava, então o que aparece aqui é o que acontece de verdade.

export type LinhaPrevia = {
  secao: Secao
  nome: string
  numeros: string
  efeito: string
  /** Já existem aqui com outro texto. Ao mesclar, fica o daqui. */
  diferentes: string[]
  /** "perde" pede atenção: alguma coisa daqui vai ser apagada. */
  tom: 'normal' | 'ignorada' | 'perde'
}

const NOMES: Record<Secao, string> = {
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

/** Só aparecem quando existem no arquivo ou aqui, para a lista não crescer à toa. */
const OPCIONAIS: readonly Secao[] = [
  'telas_nao_mexer',
  'pdv_observacoes',
  'links',
  'anotacoes',
  'chamadasModelos',
  'fotos',
]

const IGNORADA: Record<Exclude<SituacaoSecao, 'ok'>, string> = {
  vazia: 'ignorada (arquivo vazio)',
  ausente: 'ignorada (não veio no arquivo)',
  formato: 'ignorada (formato errado no arquivo)',
}

function ehLista(secao: Secao): secao is NomeLista {
  return (NOMES_LISTAS as readonly Secao[]).includes(secao)
}

function contarParte<K extends ChaveReferencia>(dados: Dados, chave: K): number {
  const registro = dados.referencia.find(({ id }) => id === chave)
  return registro ? contarReferencia(registro.id, registro.valor) : 0
}

function contar(dados: Dados, secao: Secao): number {
  return ehLista(secao) || secao === 'fotos' ? dados[secao].length : contarParte(dados, secao)
}

/** "3 novos, 82 já existem (ficam como estão)", pulando o que está zerado. */
function descreverMescla({ novos, iguais, diferentes }: ResumoMescla): string {
  const existem = iguais + diferentes.length
  return [
    novos > 0 ? plural(novos, 'será novo', 'serão novos') : 'nenhum novo',
    existem > 0 &&
      plural(existem, 'já existe (fica como está)', 'já existem (ficam como estão)'),
  ]
    .filter(Boolean)
    .join(', ')
}

export function preverImportacao(
  atual: Dados,
  { dados: arquivo, secoes }: ArquivoLido,
  modo: 'mesclar' | 'substituir',
): LinhaPrevia[] {
  const mescla = mesclarConteudo(atual, arquivo)
  const futuro = modo === 'mesclar' ? mescla.dados : completarIds(arquivo)

  function aoMesclar(secao: Secao): Omit<LinhaPrevia, 'secao' | 'nome'> {
    const [tenho, traz, depois] = [atual, arquivo, futuro].map((dados) => contar(dados, secao))
    const resumo = mescla.porSecao[secao]
    const situacao = secoes[secao]
    // Conta de verdade, em vez de só prometer: tem que dar zero sempre.
    const apagados = tenho + resumo.novos - depois
    const garantia =
      apagados === 0
        ? 'Nenhum item será apagado.'
        : `Atenção: ${plural(apagados, 'item será apagado', 'itens serão apagados')}.`
    const efeito = situacao === 'ok' ? descreverMescla(resumo) : IGNORADA[situacao]
    return {
      numeros: `Já tenho ${tenho}, o arquivo traz ${traz}`,
      efeito: `${efeito}. ${garantia}`,
      diferentes: resumo.diferentes,
      tom: apagados !== 0 ? 'perde' : situacao === 'ok' ? 'normal' : 'ignorada',
    }
  }

  function aoSubstituir(secao: Secao): Omit<LinhaPrevia, 'secao' | 'nome'> {
    const [tenho, traz] = [atual, arquivo].map((dados) => contar(dados, secao))
    // Some daqui tudo que não está no arquivo. O que está nos dois só é trocado.
    const { iguais, diferentes } = mescla.porSecao[secao]
    const apagados = tenho - iguais - diferentes.length
    const situacao = secoes[secao]
    const partes = [
      apagados > 0 && plural(apagados, 'item daqui será apagado', 'itens daqui serão apagados'),
      diferentes.length > 0 &&
        plural(diferentes.length, 'troca de texto', 'trocam de texto') + ' pela versão do arquivo',
      situacao === 'ok' ? 'fica só o que está no arquivo' : tenho === 0 && IGNORADA[situacao],
      situacao !== 'ok' && tenho > 0 && 'o arquivo não traz nada aqui',
    ].filter(Boolean)
    return {
      numeros: `Já tenho ${tenho}, o arquivo traz ${traz}`,
      efeito: `${partes.join(', ')}.`,
      diferentes: [],
      tom: apagados + diferentes.length > 0 ? 'perde' : situacao === 'ok' ? 'normal' : 'ignorada',
    }
  }

  return SECOES.filter(
    (secao) =>
      !OPCIONAIS.includes(secao) || secoes[secao] !== 'ausente' || contar(atual, secao) > 0,
  ).map((secao) => ({
    secao,
    nome: NOMES[secao],
    ...(modo === 'mesclar' ? aoMesclar(secao) : aoSubstituir(secao)),
  }))
}

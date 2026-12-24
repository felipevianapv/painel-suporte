import { type Dados, type Secao, SECOES } from '../../db/tipos.ts'
import { plural } from '../../lib/formato.ts'
import type { ArquivoLido, SituacaoSecao } from '../../lib/lerArquivo.ts'
import { mesclarConteudo, substituirTudo } from '../../lib/mesclarConteudo.ts'
import type { ResumoMescla } from '../../lib/parear.ts'
import { contarDados, NOMES } from './contagem.ts'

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

/** Só aparecem quando existem no arquivo ou aqui, para a lista não crescer à toa. */
const OPCIONAIS: readonly Secao[] = [
  'telas_nao_mexer',
  'pdv_observacoes',
  'links',
  'anotacoes',
  'chamadasModelos',
  'fotos',
  'favoritos',
  'grupos',
]

const IGNORADA: Record<Exclude<SituacaoSecao, 'ok'>, string> = {
  vazia: 'ignorada (arquivo vazio)',
  ausente: 'ignorada (não veio no arquivo)',
  formato: 'ignorada (formato errado no arquivo)',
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
  const futuro = modo === 'mesclar' ? mescla.dados : substituirTudo(atual, arquivo)
  const [contaAtual, contaArquivo, contaFutura] = [atual, arquivo, futuro].map(contarDados)

  function aoMesclar(secao: Secao): Omit<LinhaPrevia, 'secao' | 'nome'> {
    const [tenho, traz] = [contaAtual[secao], contaArquivo[secao]]
    const resumo = mescla.porSecao[secao]
    const situacao = secoes[secao]
    // Conta de verdade, em vez de só prometer: tem que dar zero sempre.
    const apagados = tenho + resumo.novos - contaFutura[secao]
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
    const [tenho, traz] = [contaAtual[secao], contaArquivo[secao]]
    // Some daqui tudo que não está no arquivo. O que está nos dois só é trocado.
    const { iguais, diferentes } = mescla.porSecao[secao]
    const situacao = secoes[secao]
    // Um backup de antes dos favoritos não apaga os daqui: veja substituirTudo.
    const ficam = (secao === 'favoritos' || secao === 'grupos') && !arquivo.preferencias
    const apagados = ficam ? tenho - contaFutura[secao] : tenho - iguais - diferentes.length
    const partes = [
      apagados > 0 && plural(apagados, 'item daqui será apagado', 'itens daqui serão apagados'),
      diferentes.length > 0 &&
        plural(diferentes.length, 'troca de texto', 'trocam de texto') + ' pela versão do arquivo',
      situacao === 'ok' ? 'fica só o que está no arquivo' : tenho === 0 && IGNORADA[situacao],
      situacao !== 'ok' &&
        tenho > 0 &&
        (ficam ? 'o arquivo não tem esta parte, ficam os daqui' : 'o arquivo não traz nada aqui'),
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
      !OPCIONAIS.includes(secao) || secoes[secao] !== 'ausente' || contaAtual[secao] > 0,
  ).map((secao) => ({
    secao,
    nome: NOMES[secao],
    ...(modo === 'mesclar' ? aoMesclar(secao) : aoSubstituir(secao)),
  }))
}

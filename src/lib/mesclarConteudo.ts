import {
  type Base,
  type ChaveReferencia,
  type Dados,
  dadosVazios,
  type Foto,
  type Listas,
  type NomeLista,
  NOMES_LISTAS,
  type RegistroDe,
  type RegistroMetaDe,
  type RegistroReferencia,
  type Secao,
  SECOES,
} from '../db/tipos.ts'
import { contarReferencia, juntarReferencia } from './mesclarReferencia.ts'
import { parear, type Passo, porChave, type ResumoMescla, resumoZerado } from './parear.ts'
import { mesclarPreferencias, soExistentes } from './preferencias.ts'
import { normalizarTitulo } from './texto.ts'

// O "título" de cada tipo. Rejeições e mensagens usam dois campos porque o
// mesmo código, ou a mesma mensagem, pode aparecer com significados diferentes.
const TITULO: { [N in NomeLista]: (item: RegistroDe<N>) => string } = {
  cola: (i) => i.titulo,
  rejeicoes: (i) => `${i.codigo} | ${i.mensagem}`,
  mensagensSistema: (i) => `${i.mensagem} | ${i.onde}`,
  whatsapp: (i) => i.titulo,
  links: (i) => i.url,
  anotacoes: (i) => i.titulo,
  chamadasModelos: (i) => i.nome,
}

export function chaveDoItem<N extends NomeLista>(lista: N, item: RegistroDe<N>): string {
  return normalizarTitulo(TITULO[lista](item))
}

/** Só o conteúdo, sem datas nem controle, para saber se dois itens são iguais. */
function conteudoDe(item: Base): string {
  const controle = ['id', 'criadoEm', 'atualizadoEm', 'editadoEm', 'chaveArquivo', 'usos']
  const campos = Object.entries(item).filter(([campo]) => !controle.includes(campo))
  return JSON.stringify(campos.sort(([a], [b]) => (a < b ? -1 : 1)))
}

function usosDe(item: Base): number {
  return 'usos' in item && typeof item.usos === 'number' ? item.usos : 0
}

type ListaMesclada<T> = { itens: T[]; trocaDeId: Map<string, string> }

/**
 * Como reconhecer que um item do arquivo já está aqui: primeiro pelo id; com o
 * que sobrou, pelo título que ele tinha no arquivo.
 */
function passosDe<N extends NomeLista>(lista: N): Passo<RegistroDe<N>>[] {
  type Item = RegistroDe<N>
  const id = (item: Item) => item.id || null
  const doArquivo = (item: Item) => item.chaveArquivo
  return [
    { meu: id, novo: id },
    ...porChave<Item>({ meu: doArquivo, novo: doArquivo }, conteudoDe),
    // Item meu só casa por título se o que chega não tem id para comparar.
    // Senão, duas anotações diferentes com o mesmo título virariam uma só.
    ...porChave<Item>(
      {
        meu: (item) => (item.chaveArquivo === null ? chaveDoItem(lista, item) : null),
        novo: (item) => (item.id ? null : (item.chaveArquivo ?? chaveDoItem(lista, item))),
      },
      conteudoDe,
    ),
  ]
}

function mesclarLista<N extends NomeLista>(
  lista: N,
  atuais: readonly RegistroDe<N>[],
  novos: readonly RegistroDe<N>[],
  resumo: ResumoMescla,
): ListaMesclada<RegistroDe<N>> {
  const itens = [...atuais]
  const trocaDeId = new Map<string, string>()
  const idsUsados = new Set(atuais.map((item) => item.id))
  const pares = parear(atuais, novos, passosDe(lista))

  novos.forEach((novo, i) => {
    const posicao = pares[i]
    if (posicao === undefined) {
      // Id repetido no arquivo ganha outro, senão um item gravaria por cima do outro.
      const id = novo.id !== '' && !idsUsados.has(novo.id) ? novo.id : crypto.randomUUID()
      idsUsados.add(id)
      itens.push({ ...novo, id })
      resumo.novos++
      return
    }

    // Já existe: fica o daqui. Só o contador de usos aceita o maior dos dois.
    const local = atuais[posicao]
    if (novo.id && novo.id !== local.id) trocaDeId.set(novo.id, local.id)
    if (usosDe(novo) > usosDe(local)) itens[posicao] = { ...local, usos: usosDe(novo) }

    if (conteudoDe(local) === conteudoDe(novo)) resumo.iguais++
    else resumo.diferentes.push(nomeDosDois(lista, local, novo))
  })
  return { itens, trocaDeId }
}

/** Se o id é o mesmo mas o título não, mostra os dois: podem ser outro assunto. */
function nomeDosDois<N extends NomeLista>(lista: N, local: RegistroDe<N>, novo: RegistroDe<N>) {
  const [daqui, deLa] = [TITULO[lista](local), TITULO[lista](novo)]
  const mesmo = normalizarTitulo(daqui) === normalizarTitulo(deLa)
  return mesmo ? daqui : `${daqui} (no arquivo: ${deLa})`
}

/**
 * Junta um arquivo ao que já existe. Nunca apaga nem troca nada: o que está nos
 * dois fica com a versão daqui, e do arquivo entra só o que é novo.
 */
export function mesclarConteudo(
  atual: Dados,
  novo: Dados,
): { dados: Dados; porSecao: Record<Secao, ResumoMescla> } {
  const dados = dadosVazios()
  const trocas = new Map<NomeLista, Map<string, string>>()
  const porSecao = Object.fromEntries(
    SECOES.map((secao) => [secao, resumoZerado()]),
  ) as Record<Secao, ResumoMescla>

  function juntar<N extends NomeLista>(lista: N) {
    const resultado = mesclarLista(lista, atual[lista], novo[lista], porSecao[lista])
    const destino: Pick<Listas, N> = dados
    destino[lista] = resultado.itens as Listas[N]
    trocas.set(lista, resultado.trocaDeId)
  }
  NOMES_LISTAS.forEach((lista) => juntar(lista))

  // Se o dono da foto já existia aqui com outro id, a foto passa a usar o daqui.
  const idsDeFotos = new Set(atual.fotos.map((foto) => foto.id))
  const fotosNovas = novo.fotos
    .filter((foto) => !idsDeFotos.has(foto.id))
    .map((foto): Foto => {
      return { ...foto, donoId: trocas.get(foto.donoTipo)?.get(foto.donoId) ?? foto.donoId }
    })
  dados.fotos = [...atual.fotos, ...fotosNovas]
  porSecao.fotos.novos = fotosNovas.length
  porSecao.fotos.iguais = novo.fotos.length - fotosNovas.length

  function juntarParte<K extends ChaveReferencia>(chave: K, doArquivo: RegistroMetaDe<K>) {
    const local = atual.referencia.find((registro) => registro.id === chave) as
      | RegistroMetaDe<K>
      | undefined
    if (!local) {
      porSecao[chave].novos = contarReferencia(chave, doArquivo.valor)
      return doArquivo
    }
    const valor = juntarReferencia(chave, local.valor, doArquivo.valor, porSecao[chave])
    return { ...local, valor }
  }
  const referencia = new Map(atual.referencia.map((registro) => [registro.id, registro]))
  for (const registro of novo.referencia) {
    referencia.set(registro.id, juntarParte(registro.id, registro) as RegistroReferencia)
  }
  dados.referencia = [...referencia.values()]

  // Os favoritos do arquivo passam a apontar para os ids daqui, como as fotos.
  const idsDaCola = new Set(dados.cola.map((item) => item.id))
  const preferencias = novo.preferencias && {
    ...novo.preferencias,
    favoritos: novo.preferencias.favoritos.map((id) => trocas.get('cola')?.get(id) ?? id),
  }
  dados.preferencias = mesclarPreferencias(
    atual.preferencias,
    preferencias && soExistentes(preferencias, idsDaCola),
    porSecao,
  )

  return { dados, porSecao }
}

/** Só o que está no arquivo, dando id a quem não tem. */
export function completarIds(dados: Dados): Dados {
  return mesclarConteudo(dadosVazios(), dados).dados
}

/**
 * "Substituir tudo": fica só o arquivo. Se ele é de antes dos favoritos e dos
 * grupos, os daqui continuam, menos os de itens que saíram.
 */
export function substituirTudo(atual: Dados, arquivo: Dados): Dados {
  const dados = completarIds(arquivo)
  if (dados.preferencias || !atual.preferencias) return dados
  const idsDaCola = new Set(dados.cola.map((item) => item.id))
  return { ...dados, preferencias: soExistentes(atual.preferencias, idsDaCola) }
}

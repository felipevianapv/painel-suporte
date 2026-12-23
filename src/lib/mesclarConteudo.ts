import {
  type Base,
  type Dados,
  dadosVazios,
  type Foto,
  type Listas,
  type NomeLista,
  NOMES_LISTAS,
  type RegistroDe,
} from '../db/tipos.ts'
import { semAcento } from './texto.ts'

export type TipoArquivo = 'conteudo' | 'backup'

export type ResumoMescla = {
  novos: number
  atualizados: number
  /** Já existiam e ficaram como estavam, porque a versão daqui vale mais. */
  mantidos: number
  iguais: number
}

export function normalizarTitulo(texto: string): string {
  return semAcento(texto).toLowerCase().replace(/\s+/g, ' ').trim()
}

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

/**
 * O item que chega deve entrar no lugar do que já está aqui?
 *
 * - Conteúdo da empresa: só se eu não criei nem editei o daqui.
 * - Backup: o que eu editei vale mais que o não editado. Se os dois foram
 *   editados, vale a edição mais recente.
 */
function novoVence(local: Base, novo: Base, tipo: TipoArquivo): boolean {
  if (tipo === 'conteudo') return local.chaveArquivo !== null && local.editadoEm === null
  const [daqui, deLa] = [local.editadoEm ?? '', novo.editadoEm ?? '']
  if (daqui !== deLa) return deLa > daqui
  return novo.atualizadoEm > local.atualizadoEm
}

function usosDe(item: Base): number {
  return 'usos' in item && typeof item.usos === 'number' ? item.usos : 0
}

type ListaMesclada<T> = { itens: T[]; trocaDeId: Map<string, string> }

function mesclarLista<N extends NomeLista>(
  lista: N,
  atuais: readonly RegistroDe<N>[],
  novos: readonly RegistroDe<N>[],
  tipo: TipoArquivo,
  resumo: ResumoMescla,
): ListaMesclada<RegistroDe<N>> {
  const itens = [...atuais]
  const trocaDeId = new Map<string, string>()
  const parDe = new Map<RegistroDe<N>, number>()
  const usados = new Set<number>()

  function parear(novo: RegistroDe<N>, combina: (local: RegistroDe<N>) => boolean) {
    if (parDe.has(novo)) return
    const posicao = atuais.findIndex((local, i) => !usados.has(i) && combina(local))
    if (posicao < 0) return
    parDe.set(novo, posicao)
    usados.add(posicao)
  }

  // Primeiro todos os pares por id. Só depois, com o que sobrou, por título.
  for (const novo of novos) {
    if (novo.id) parear(novo, (local) => local.id === novo.id)
  }
  for (const novo of novos) {
    const chave = novo.chaveArquivo ?? chaveDoItem(lista, novo)
    parear(novo, (local) => {
      if (local.chaveArquivo !== null) {
        return novo.chaveArquivo !== null && local.chaveArquivo === chave
      }
      // Item meu só casa por título se o que chega não tem id para comparar.
      // Senão, duas anotações diferentes com o mesmo título virariam uma só.
      return !novo.id && chaveDoItem(lista, local) === chave
    })
  }

  for (const novo of novos) {
    const posicao = parDe.get(novo)
    if (posicao === undefined) {
      // Id repetido no arquivo ganha outro, senão um item gravaria por cima do outro.
      const idLivre = novo.id !== '' && !itens.some((item) => item.id === novo.id)
      itens.push(idLivre ? novo : { ...novo, id: crypto.randomUUID() })
      resumo.novos++
      continue
    }

    const local = atuais[posicao]
    if (novo.id && novo.id !== local.id) trocaDeId.set(novo.id, local.id)
    // O contador de usos nunca diminui.
    const usos = Math.max(usosDe(local), usosDe(novo))
    const comUsos = 'usos' in local ? { usos } : {}

    if (conteudoDe(local) === conteudoDe(novo)) {
      itens[posicao] = { ...local, ...comUsos }
      resumo.iguais++
    } else if (novoVence(local, novo, tipo)) {
      itens[posicao] = { ...novo, ...comUsos, id: local.id, criadoEm: local.criadoEm }
      resumo.atualizados++
    } else {
      itens[posicao] = { ...local, ...comUsos }
      resumo.mantidos++
    }
  }
  return { itens, trocaDeId }
}

/** Junta um arquivo ao que já existe. Nunca apaga nada do que já existe. */
export function mesclarConteudo(
  atual: Dados,
  novo: Dados,
  tipo: TipoArquivo,
): { dados: Dados; resumo: ResumoMescla } {
  const resumo: ResumoMescla = { novos: 0, atualizados: 0, mantidos: 0, iguais: 0 }
  const dados = dadosVazios()
  const trocas = new Map<NomeLista, Map<string, string>>()

  function juntar<N extends NomeLista>(lista: N) {
    const resultado = mesclarLista(lista, atual[lista], novo[lista], tipo, resumo)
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

  // Partes só de consulta não são editáveis no app. Do conteúdo vale sempre o
  // arquivo; do backup, vale a mais recente.
  const referencia = new Map(atual.referencia.map((registro) => [registro.id, registro]))
  for (const registro of novo.referencia) {
    const local = referencia.get(registro.id)
    if (!local || tipo === 'conteudo' || registro.atualizadoEm > local.atualizadoEm) {
      referencia.set(registro.id, registro)
    }
  }
  dados.referencia = [...referencia.values()]

  return { dados, resumo }
}

/** Para "Substituir tudo": usa só o arquivo, dando id a quem não tem. */
export function completarIds(dados: Dados): Dados {
  return mesclarConteudo(dadosVazios(), dados, 'backup').dados
}

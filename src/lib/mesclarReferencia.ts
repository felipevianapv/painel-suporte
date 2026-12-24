import type { ChaveReferencia, Referencia } from '../db/tipos.ts'
import type { NoMotivo } from './conteudo.ts'
import { parear, type Passo, porChave, type ResumoMescla } from './parear.ts'
import { normalizarTitulo } from './texto.ts'

// Junta as partes só de consulta. Regra única: o que já existe aqui fica como
// está, e do arquivo entra só o que é novo.

/** Vazio de verdade: '', [], {} ou um objeto em que tudo é vazio. */
export function estaVazio(valor: unknown): boolean {
  if (valor === null || valor === undefined || valor === '') return true
  if (Array.isArray(valor)) return valor.length === 0
  return typeof valor === 'object' && Object.values(valor).every(estaVazio)
}

type Comparar<T> = {
  /** O que faz dois itens serem "o mesmo". */
  chave: (item: T) => string
  /** Como o item aparece no resumo. */
  titulo: (item: T) => string
  id?: (item: T) => string | undefined
}

/** O id não conta: o mesmo item pode ter vindo sem ele de um arquivo antigo. */
function conteudoDe(item: unknown): string {
  return JSON.stringify(item, (campo, valor: unknown) => (campo === 'id' ? undefined : valor))
}

function juntar<T>(
  meus: readonly T[],
  novos: readonly T[],
  { chave, titulo, id }: Comparar<T>,
  resumo: ResumoMescla,
): T[] {
  const idDe = (item: T) => id?.(item) || null
  const passos: Passo<T>[] = [
    { meu: idDe, novo: idDe },
    ...porChave<T>({ meu: chave, novo: chave }, conteudoDe),
  ]
  const pares = parear(meus, novos, passos)
  const entram = novos.filter((novo, i) => {
    const posicao = pares[i]
    if (posicao === undefined) {
      resumo.novos++
      return true
    }
    if (conteudoDe(meus[posicao]) === conteudoDe(novo)) resumo.iguais++
    else resumo.diferentes.push(titulo(meus[posicao]))
    return false
  })
  return [...meus, ...entram]
}

/** Um valor só, como um horário ou um aviso: fica o daqui, se houver. */
function umSo<T>(meu: T, novo: T, titulo: string, resumo: ResumoMescla): T {
  if (estaVazio(novo)) return meu
  if (estaVazio(meu)) {
    resumo.novos++
    return novo
  }
  if (conteudoDe(meu) === conteudoDe(novo)) resumo.iguais++
  else resumo.diferentes.push(titulo)
  return meu
}

const TEXTO: Comparar<string> = { chave: normalizarTitulo, titulo: (texto) => texto }

/** Usa o código. Sem código, o nome, com uma marca para um não bater com o outro. */
function porCodigo(codigo: string, reserva: string): string {
  return codigo ? `codigo:${normalizarTitulo(codigo)}` : `nome:${normalizarTitulo(reserva)}`
}
const comNome = (codigo: string, nome: string) => [codigo, nome].filter(Boolean).join(' ')

const ehRamo = (no: NoMotivo) => typeof no !== 'string'
const nomeDoNo = (no: NoMotivo) => (typeof no === 'string' ? no : no.nome)

/** Todos os motivos da árvore, contando os de dentro. */
function contarNos(nos: readonly NoMotivo[]): number {
  return nos.reduce((soma, no) => soma + 1 + (typeof no === 'string' ? 0 : contarNos(no.filhos)), 0)
}

function juntarArvore(
  meus: readonly NoMotivo[],
  novos: readonly NoMotivo[],
  resumo: ResumoMescla,
): NoMotivo[] {
  const chave = (no: NoMotivo) => `${ehRamo(no)}:${normalizarTitulo(nomeDoNo(no))}`
  const pares = parear(meus, novos, [{ meu: chave, novo: chave }])
  const arvore = [...meus]
  novos.forEach((novo, i) => {
    const posicao = pares[i]
    if (posicao === undefined) {
      resumo.novos += contarNos([novo])
      arvore.push(novo)
      return
    }
    resumo.iguais++
    const meu = meus[posicao]
    if (typeof meu !== 'string' && typeof novo !== 'string') {
      arvore[posicao] = { ...meu, filhos: juntarArvore(meu.filhos, novo.filhos, resumo) }
    }
  })
  return arvore
}

type Regra<K extends ChaveReferencia> = {
  juntar: (meu: Referencia[K], novo: Referencia[K], resumo: ResumoMescla) => Referencia[K]
  /** Quantos itens há nesta parte. */
  contar: (valor: Referencia[K]) => number
}

function lista<T>(comparar: Comparar<T>) {
  return {
    juntar: (meu: T[], novo: T[], resumo: ResumoMescla) => juntar(meu, novo, comparar, resumo),
    contar: (valor: T[]) => valor.length,
  }
}

const cheios = (valores: readonly unknown[]) => valores.filter((valor) => !estaVazio(valor)).length

const REGRAS: { [K in ChaveReferencia]: Regra<K> } = {
  telas: lista({
    chave: (t) => porCodigo(t.codigo, t.nome),
    titulo: (t) => comNome(t.codigo, t.nome),
  }),
  // O mesmo código de função pode existir em telas diferentes.
  funcoes: lista({
    chave: (f) => `${porCodigo(f.codigo, f.nome)}|${normalizarTitulo(f.tela)}`,
    titulo: (f) => comNome(f.codigo, f.nome),
  }),
  pdv_codigos: lista({
    chave: (c) => porCodigo(c.codigo, c.funcao),
    titulo: (c) => comNome(c.codigo, c.funcao),
  }),
  pdv_observacoes: lista(TEXTO),
  glossario: lista({ chave: (g) => normalizarTitulo(g.termo), titulo: (g) => g.termo }),
  casos: lista({
    id: (c) => c.id,
    chave: (c) => normalizarTitulo(c.titulo || c.licao),
    titulo: (c) => c.titulo || c.licao,
  }),
  telas_nao_mexer: {
    juntar: (meu, novo, resumo) => umSo(meu, novo, 'Aviso das telas', resumo),
    contar: (valor) => cheios([valor]),
  },
  chamada: {
    juntar: (meu, novo, resumo) => {
      const campo = (nome: keyof typeof meu.campos_padrao) =>
        umSo(meu.campos_padrao[nome], novo.campos_padrao[nome], `Campo padrão: ${nome}`, resumo)
      return {
        campos_padrao: {
          status: campo('status'),
          tipo_chamada: campo('tipo_chamada'),
          tipo_atendimento: campo('tipo_atendimento'),
          processo: campo('processo'),
        },
        regras: juntar(meu.regras, novo.regras, TEXTO, resumo),
        arvore_motivo: juntarArvore(meu.arvore_motivo, novo.arvore_motivo, resumo),
        atalhos_motivo: juntar(
          meu.atalhos_motivo,
          novo.atalhos_motivo,
          { chave: (a) => normalizarTitulo(a.situacao), titulo: (a) => a.situacao },
          resumo,
        ),
        exemplos: juntar(
          meu.exemplos,
          novo.exemplos,
          { chave: (e) => normalizarTitulo(e.descricao), titulo: (e) => e.descricao },
          resumo,
        ),
      }
    },
    contar: (c) =>
      cheios(Object.values(c.campos_padrao)) +
      c.regras.length +
      contarNos(c.arvore_motivo) +
      c.atalhos_motivo.length +
      c.exemplos.length,
  },
  plantao: {
    juntar: (meu, novo, resumo) => ({
      expediente: umSo(meu.expediente, novo.expediente, 'Horários do expediente', resumo),
      plantao: umSo(meu.plantao, novo.plantao, 'Horários do plantão', resumo),
      observacao_horario_hetosoft: umSo(
        meu.observacao_horario_hetosoft,
        novo.observacao_horario_hetosoft,
        'Observação dos horários',
        resumo,
      ),
      regras: juntar(meu.regras, novo.regras, TEXTO, resumo),
    }),
    contar: (p) =>
      cheios([p.expediente, p.plantao, p.observacao_horario_hetosoft]) + p.regras.length,
  },
}

export function contarReferencia<K extends ChaveReferencia>(chave: K, valor: Referencia[K]): number {
  return REGRAS[chave].contar(valor)
}

export function juntarReferencia<K extends ChaveReferencia>(
  chave: K,
  meu: Referencia[K],
  novo: Referencia[K],
  resumo: ResumoMescla,
): Referencia[K] {
  return REGRAS[chave].juntar(meu, novo, resumo)
}

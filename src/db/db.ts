import { type DBSchema, type IDBPDatabase, type IDBPTransaction, openDB } from 'idb'
import { mesclarConteudo, substituirTudo } from '../lib/mesclarConteudo.ts'
import type { ResumoMescla } from '../lib/parear.ts'
import { soExistentes } from '../lib/preferencias.ts'
import { apagarPreferencias, guardarPreferencias, lerPreferencias } from './preferencias.ts'
import {
  type Base,
  type Dados,
  dadosVazios,
  type DonoFoto,
  type Foto,
  type ItemCola,
  type Link,
  type Listas,
  type MetaLocal,
  type NomeLista,
  NOMES_LISTAS,
  type RegistroDe,
  type RegistroMeta,
  type RegistroReferencia,
} from './tipos.ts'

// Único arquivo que fala com o IndexedDB, o banco de dados do navegador.
// "Store" é como uma tabela. "Transação" é um pacote de mudanças que entra
// inteiro ou não entra: se algo falhar no meio, nada muda.

const NOME_BANCO = 'painel-suporte'
const VERSAO_BANCO = 1

type StoreDe<N extends NomeLista> = { key: string; value: RegistroDe<N> }

interface Esquema extends DBSchema {
  cola: { key: string; value: ItemCola; indexes: { categoria: string } }
  rejeicoes: StoreDe<'rejeicoes'>
  mensagensSistema: StoreDe<'mensagensSistema'>
  whatsapp: StoreDe<'whatsapp'>
  links: StoreDe<'links'>
  anotacoes: StoreDe<'anotacoes'>
  chamadasModelos: StoreDe<'chamadasModelos'>
  fotos: { key: string; value: Foto; indexes: { donoId: string } }
  meta: { key: string; value: RegistroMeta }
}

const TODOS_OS_STORES = [...NOMES_LISTAS, 'fotos', 'meta'] as const

let conexao: Promise<IDBPDatabase<Esquema>> | null = null

function abrir(): Promise<IDBPDatabase<Esquema>> {
  conexao ??= openDB<Esquema>(NOME_BANCO, VERSAO_BANCO, {
    upgrade(banco) {
      banco.createObjectStore('cola', { keyPath: 'id' }).createIndex('categoria', 'categoria')
      banco.createObjectStore('rejeicoes', { keyPath: 'id' })
      banco.createObjectStore('mensagensSistema', { keyPath: 'id' })
      banco.createObjectStore('whatsapp', { keyPath: 'id' })
      banco.createObjectStore('links', { keyPath: 'id' })
      banco.createObjectStore('anotacoes', { keyPath: 'id' })
      banco.createObjectStore('chamadasModelos', { keyPath: 'id' })
      banco.createObjectStore('fotos', { keyPath: 'id' }).createIndex('donoId', 'donoId')
      banco.createObjectStore('meta', { keyPath: 'id' })
    },
    // Outra aba quer atualizar o banco: solta a conexão para não travar.
    blocking(_atual, _nova, evento) {
      ;(evento.target as IDBDatabase).close()
      conexao = null
    },
    terminated() {
      conexao = null
    },
  }).catch((erro: unknown) => {
    conexao = null // permite tentar de novo
    throw erro
  })
  return conexao
}

/** Traduz o erro do navegador para uma frase que ajuda a resolver. */
export function explicarErro(erro: unknown): string {
  const nome = erro instanceof Error || erro instanceof DOMException ? erro.name : ''
  if (nome === 'QuotaExceededError') {
    return 'O espaço do navegador acabou. Exporte um backup e apague fotos antigas.'
  }
  if (nome === 'VersionError') {
    return 'Os dados são de uma versão mais nova do painel. Recarregue a página para atualizar.'
  }
  return 'O navegador não deixou usar o armazenamento. Isso acontece em janela anônima ou quando os dados de sites estão bloqueados nas configurações.'
}

/* ---------- Ler, salvar e excluir (serve para qualquer lista) ---------- */

export async function listar<N extends NomeLista>(lista: N): Promise<RegistroDe<N>[]> {
  const banco = await abrir()
  return (await banco.getAll(lista)) as RegistroDe<N>[]
}

/** Salva uma edição minha. Sem id, cria um item novo. */
export async function salvar<N extends NomeLista>(lista: N, item: RegistroDe<N>): Promise<void> {
  await (await abrir()).put(lista, carimbar(item))
}

/** Salva o item e as fotos novas dele juntos: ou entra tudo, ou nada. */
export async function salvarComFotos<N extends DonoFoto>(
  lista: N,
  item: RegistroDe<N>,
  imagens: Blob[],
): Promise<void> {
  const pronto = carimbar(item)
  const tx = (await abrir()).transaction([lista, 'fotos'], 'readwrite')
  await Promise.all([
    tx.objectStore(lista).put(pronto),
    ...imagens.map((imagem, i) =>
      tx.objectStore('fotos').put(novaFoto(lista, pronto.id, imagem, i)),
    ),
    tx.done,
  ])
}

function carimbar<T extends Base>(item: T): T {
  const agora = new Date().toISOString()
  return {
    ...item,
    id: item.id || crypto.randomUUID(),
    criadoEm: item.criadoEm || agora,
    atualizadoEm: agora,
    editadoEm: agora,
  }
}

/** Muda a ordem dos links, todos de uma vez. */
export async function ordenarLinks(links: Link[]): Promise<void> {
  const tx = (await abrir()).transaction('links', 'readwrite')
  await Promise.all([...links.map((link, ordem) => tx.store.put({ ...link, ordem })), tx.done])
}

/** Soma um uso à mensagem. Não conta como edição minha. */
export async function registrarUso(id: string): Promise<void> {
  const tx = (await abrir()).transaction('whatsapp', 'readwrite')
  const mensagem = await tx.store.get(id)
  if (mensagem) await tx.store.put({ ...mensagem, usos: mensagem.usos + 1 })
  await tx.done
}

/** Exclui um item e as fotos dele. */
export async function excluir(lista: NomeLista, id: string): Promise<void> {
  const banco = await abrir()
  const tx = banco.transaction([lista, 'fotos'], 'readwrite')
  await tx.objectStore(lista).delete(id)
  const fotos = tx.objectStore('fotos')
  for (const foto of await fotos.index('donoId').getAllKeys(id)) await fotos.delete(foto)
  await tx.done
}

/* ---------- Meta: fatos deste navegador ---------- */

function registroMeta<K extends keyof MetaLocal>(id: K, valor: MetaLocal[K]): RegistroMeta {
  const agora = new Date().toISOString()
  return { id, valor, criadoEm: agora, atualizadoEm: agora } as RegistroMeta
}

export async function guardarMeta<K extends keyof MetaLocal>(
  id: K,
  valor: MetaLocal[K],
): Promise<void> {
  await (await abrir()).put('meta', registroMeta(id, valor))
}

export async function lerMeta(): Promise<RegistroMeta[]> {
  return (await abrir()).getAll('meta')
}

/* ---------- Fotos ---------- */

/** `posicao` soma 1 ms por foto: salvas juntas, elas mantêm a ordem escolhida. */
function novaFoto(donoTipo: DonoFoto, donoId: string, imagem: Blob, posicao = 0): Foto {
  const agora = new Date(Date.now() + posicao).toISOString()
  return { id: crypto.randomUUID(), donoTipo, donoId, imagem, criadoEm: agora, atualizadoEm: agora }
}

/** Ids das fotos de cada item, sem carregar as imagens. */
export async function idsDasFotos(): Promise<Record<string, string[]>> {
  const porDono: Record<string, string[]> = {}
  const indice = (await abrir()).transaction('fotos').store.index('donoId')
  let cursor = await indice.openKeyCursor()
  while (cursor) {
    ;(porDono[cursor.key] ??= []).push(cursor.primaryKey)
    cursor = await cursor.continue()
  }
  return porDono
}

/** Fotos de um item, da mais antiga para a mais nova. */
export async function listarFotos(donoId: string): Promise<Foto[]> {
  const fotos = await (await abrir()).getAllFromIndex('fotos', 'donoId', donoId)
  return fotos.sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
}

export async function adicionarFoto(
  donoTipo: DonoFoto,
  donoId: string,
  imagem: Blob,
): Promise<void> {
  await (await abrir()).put('fotos', novaFoto(donoTipo, donoId, imagem))
}

export async function excluirFoto(id: string): Promise<void> {
  await (await abrir()).delete('fotos', id)
}

/* ---------- Importar, exportar e apagar ---------- */

const META_LOCAL: readonly string[] = ['ultimoBackup', 'ultimaImportacao', 'copiaAntes'] satisfies (keyof MetaLocal)[]

export function ehReferencia(registro: RegistroMeta): registro is RegistroReferencia {
  return !META_LOCAL.includes(registro.id)
}

type TransacaoTotal<Modo extends IDBTransactionMode> = IDBPTransaction<
  Esquema,
  typeof TODOS_OS_STORES,
  Modo
>

async function lerDaTransacao<Modo extends IDBTransactionMode>(
  tx: TransacaoTotal<Modo>,
): Promise<Dados> {
  const dados = dadosVazios()
  async function preencher<N extends NomeLista>(lista: N) {
    const destino: Pick<Listas, N> = dados
    destino[lista] = (await tx.objectStore(lista).getAll()) as Listas[N]
  }
  await Promise.all(NOMES_LISTAS.map((lista) => preencher(lista)))
  dados.fotos = await tx.objectStore('fotos').getAll()
  dados.referencia = (await tx.objectStore('meta').getAll()).filter(ehReferencia)
  dados.preferencias = soExistentes(
    lerPreferencias(),
    new Set(dados.cola.map((item) => item.id)),
  )
  return dados
}

/** Lê tudo de uma vez, para o backup ser um retrato de um só momento. */
export async function lerTudo(): Promise<Dados> {
  const tx = (await abrir()).transaction(TODOS_OS_STORES, 'readonly')
  const dados = await lerDaTransacao(tx)
  await tx.done
  return dados
}

/**
 * Grava um arquivo já conferido e devolve o que a mescla fez em cada parte.
 * Ler, mesclar e gravar acontecem em uma transação só: se faltar espaço ou der erro, tudo continua como estava.
 * A `copia` é o backup de antes: ou entra junto com a importação, ou nada entra.
 */
export async function importar(
  novo: Dados,
  modo: 'mesclar' | 'substituir',
  copia: Blob | null,
): Promise<ResumoMescla[]> {
  const tx = (await abrir()).transaction(TODOS_OS_STORES, 'readwrite')
  // O erro de verdade sai no "catch" lá embaixo; aqui é só para o navegador
  // não reclamar de um segundo erro igual.
  tx.done.catch(() => undefined)
  const tarefas: Promise<unknown>[] = []

  try {
    let dados: Dados
    let resumos: ResumoMescla[] = []
    if (modo === 'mesclar') {
      const mescla = mesclarConteudo(await lerDaTransacao(tx), novo)
      dados = mescla.dados
      resumos = Object.values(mescla.porSecao)
    } else {
      dados = substituirTudo({ ...dadosVazios(), preferencias: lerPreferencias() }, novo)
      for (const lista of NOMES_LISTAS) tarefas.push(tx.objectStore(lista).clear())
      tarefas.push(tx.objectStore('fotos').clear())
      for (const id of await tx.objectStore('meta').getAllKeys()) {
        if (!META_LOCAL.includes(id)) tarefas.push(tx.objectStore('meta').delete(id))
      }
    }

    for (const lista of NOMES_LISTAS) {
      for (const item of dados[lista]) tarefas.push(tx.objectStore(lista).put(item))
    }
    for (const foto of dados.fotos) tarefas.push(tx.objectStore('fotos').put(foto))
    for (const registro of dados.referencia) tarefas.push(tx.objectStore('meta').put(registro))
    if (copia) tarefas.push(tx.objectStore('meta').put(registroMeta('copiaAntes', copia)))

    await Promise.all([...tarefas, tx.done])
    // Só depois que o banco aceitou tudo.
    if (dados.preferencias) guardarPreferencias(dados.preferencias)
    return resumos
  } catch (erro) {
    void Promise.allSettled(tarefas)
    try {
      tx.abort()
    } catch {
      // O navegador já tinha cancelado.
    }
    throw erro
  }
}

/** Apaga o banco inteiro. Não tem volta. */
export async function apagarTudo(): Promise<void> {
  const tx = (await abrir()).transaction(TODOS_OS_STORES, 'readwrite')
  await Promise.all([...TODOS_OS_STORES.map((store) => tx.objectStore(store).clear()), tx.done])
  apagarPreferencias()
}

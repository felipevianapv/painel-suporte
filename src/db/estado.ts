import { useEffect, useSyncExternalStore } from 'react'
import { definirConteudo } from '../lib/conteudo.ts'
import {
  adicionarFoto,
  ehReferencia,
  excluir,
  excluirFoto,
  explicarErro,
  idsDasFotos,
  lerMeta,
  listar,
  ordenarLinks,
  registrarUso,
  salvar,
  salvarComFotos,
} from './db.ts'
import { esquecerItem } from './preferencias.ts'
import {
  type DonoFoto,
  type Link,
  type Listas,
  type NomeLista,
  NOMES_LISTAS,
  type Referencia,
  type RegistroDe,
  type RegistroMeta,
  type UltimaImportacao,
} from './tipos.ts'

// Cópia em memória do que está no banco, para as telas mostrarem sem esperar.
// Toda mudança grava no banco primeiro e só depois chama recarregar().

export type EstadoBanco = {
  situacao: 'abrindo' | 'pronto' | 'erro'
  /** Mensagem para mostrar quando a situação é "erro". */
  erro: string | null
  listas: Listas
  referencia: Partial<Referencia>
  contagens: Record<NomeLista, number>
  fotos: number
  /** Ids das fotos de cada item: { idDoItem: [idDaFoto, ...] }. */
  fotosPorDono: Record<string, string[]>
  /** Quantos itens eu criei ou editei, isto é, que não dá para reimportar. */
  meus: number
  /** Nada guardado, nem listas nem partes de consulta. */
  vazio: boolean
  ultimoBackup: string | null
  ultimaImportacao: (UltimaImportacao & { em: string }) | null
  /** Backup feito sozinho antes da última importação. */
  copiaAntes: { arquivo: Blob; em: string } | null
}

function contar(listas: Listas): Record<NomeLista, number> {
  return Object.fromEntries(NOMES_LISTAS.map((nome) => [nome, listas[nome].length])) as Record<
    NomeLista,
    number
  >
}

const LISTAS_VAZIAS: Listas = {
  cola: [],
  rejeicoes: [],
  mensagensSistema: [],
  whatsapp: [],
  links: [],
  anotacoes: [],
  chamadasModelos: [],
}

let atual: EstadoBanco = {
  situacao: 'abrindo',
  erro: null,
  listas: LISTAS_VAZIAS,
  referencia: {},
  contagens: contar(LISTAS_VAZIAS),
  fotos: 0,
  fotosPorDono: {},
  meus: 0,
  vazio: true,
  ultimoBackup: null,
  ultimaImportacao: null,
  copiaAntes: null,
}
const ouvintes = new Set<() => void>()

function publicar(novo: EstadoBanco) {
  atual = novo
  ouvintes.forEach((avisar) => avisar())
}

function buscar<K extends RegistroMeta['id']>(meta: RegistroMeta[], id: K) {
  return meta.find((registro): registro is Extract<RegistroMeta, { id: K }> => registro.id === id)
}

function deAaZ(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' })
}

/** O banco devolve pela ordem do id, que não diz nada. Aqui fica a ordem da tela. */
function emOrdem(listas: Listas): Listas {
  return {
    cola: listas.cola.sort((a, b) => deAaZ(a.titulo, b.titulo)),
    rejeicoes: listas.rejeicoes.sort(
      (a, b) => deAaZ(a.codigo, b.codigo) || deAaZ(a.mensagem, b.mensagem),
    ),
    mensagensSistema: listas.mensagensSistema.sort((a, b) => deAaZ(a.mensagem, b.mensagem)),
    whatsapp: listas.whatsapp.sort((a, b) => deAaZ(a.titulo, b.titulo)),
    links: listas.links.sort((a, b) => a.ordem - b.ordem || deAaZ(a.nome, b.nome)),
    // Fixadas primeiro. Depois, a mexida por último em cima.
    anotacoes: listas.anotacoes.sort(
      (a, b) =>
        Number(b.fixada) - Number(a.fixada) || b.atualizadoEm.localeCompare(a.atualizadoEm),
    ),
    chamadasModelos: listas.chamadasModelos.sort((a, b) => deAaZ(a.nome, b.nome)),
  }
}

let leituraAtual = 0

/** Relê o banco, sem avisar ninguém. É o que o app chama ao abrir. */
export async function carregar(): Promise<void> {
  const estaLeitura = ++leituraAtual
  try {
    const [
      meta,
      fotosPorDono,
      cola,
      rejeicoes,
      mensagensSistema,
      whatsapp,
      links,
      anotacoes,
      chamadasModelos,
    ] = await Promise.all([
      lerMeta(),
      idsDasFotos(),
      listar('cola'),
      listar('rejeicoes'),
      listar('mensagensSistema'),
      listar('whatsapp'),
      listar('links'),
      listar('anotacoes'),
      listar('chamadasModelos'),
    ])
    // Começou outra leitura no meio desta: a mais nova é que vale.
    if (estaLeitura !== leituraAtual) return

    const listas = emOrdem({
      cola,
      rejeicoes,
      mensagensSistema,
      whatsapp,
      links,
      anotacoes,
      chamadasModelos,
    })
    const itens = Object.values(listas).flat()
    const fotos = Object.values(fotosPorDono).flat().length
    const partes = meta.filter(ehReferencia)
    const importacao = buscar(meta, 'ultimaImportacao')
    const copia = buscar(meta, 'copiaAntes')

    definirConteudo({
      chamada: buscar(meta, 'chamada')?.valor ?? null,
      plantao: buscar(meta, 'plantao')?.valor ?? null,
    })
    publicar({
      situacao: 'pronto',
      erro: null,
      listas,
      referencia: Object.fromEntries(partes.map(({ id, valor }) => [id, valor])),
      contagens: contar(listas),
      fotos,
      fotosPorDono,
      meus: itens.filter((item) => item.chaveArquivo === null || item.editadoEm !== null).length,
      vazio: itens.length + fotos + partes.length === 0,
      ultimoBackup: buscar(meta, 'ultimoBackup')?.atualizadoEm ?? null,
      ultimaImportacao: importacao ? { ...importacao.valor, em: importacao.atualizadoEm } : null,
      copiaAntes: copia ? { arquivo: copia.valor, em: copia.atualizadoEm } : null,
    })
  } catch (erro) {
    publicar({ ...atual, situacao: 'erro', erro: explicarErro(erro) })
  }
}

/* ---------- Outras abas do painel ---------- */

// Cada aba tem a própria cópia em memória. Este canal, que só existe dentro do
// navegador, avisa as outras abas do mesmo endereço para lerem o banco de novo.
const canal = new BroadcastChannel('painel-suporte')
let formulariosAbertos = 0
let atrasada = false

canal.onmessage = () => {
  // Com um formulário aberto, espera: reler agora poderia fechar o formulário e
  // perder o que está sendo digitado.
  if (formulariosAbertos > 0) atrasada = true
  else void carregar()
}

/** Relê o banco e avisa as outras abas. Chamar depois de qualquer mudança. */
export async function recarregar(): Promise<void> {
  canal.postMessage('mudou')
  await carregar()
}

/** Todo formulário de edição usa: segura a atualização até ele fechar. */
export function useSegurarAtualizacao(): void {
  useEffect(() => {
    formulariosAbertos++
    return () => {
      formulariosAbertos--
      if (formulariosAbertos > 0 || !atrasada) return
      atrasada = false
      void carregar()
    }
  }, [])
}

export async function salvarItem<N extends NomeLista>(lista: N, item: RegistroDe<N>): Promise<void> {
  await salvar(lista, item)
  await recarregar()
}

/** Para item novo com fotos escolhidas antes de salvar. */
export async function salvarItemComFotos<N extends DonoFoto>(
  lista: N,
  item: RegistroDe<N>,
  imagens: Blob[],
): Promise<void> {
  await salvarComFotos(lista, item, imagens)
  await recarregar()
}

export async function guardarFoto(tipo: DonoFoto, donoId: string, imagem: Blob): Promise<void> {
  await adicionarFoto(tipo, donoId, imagem)
  await recarregar()
}

export async function apagarFoto(id: string): Promise<void> {
  await excluirFoto(id)
  await recarregar()
}

export async function excluirItem(lista: NomeLista, id: string): Promise<void> {
  await excluir(lista, id)
  if (lista === 'cola') esquecerItem(id)
  await recarregar()
}

export async function reordenarLinks(links: Link[]): Promise<void> {
  await ordenarLinks(links)
  await recarregar()
}

/** Se não der para contar o uso, tudo bem: o texto já foi copiado. */
export async function contarUso(id: string): Promise<void> {
  try {
    await registrarUso(id)
    await recarregar()
  } catch {
    // Só a ordem "mais usadas" fica um pouco atrasada.
  }
}

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar)
  return () => ouvintes.delete(avisar)
}

export function useEstadoBanco(): EstadoBanco {
  return useSyncExternalStore(assinar, () => atual)
}

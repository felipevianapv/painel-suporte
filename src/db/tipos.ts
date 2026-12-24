import type { ConteudoChamada, ConteudoPlantao } from '../lib/conteudo.ts'
import type { FormularioChamada } from '../lib/montarChamada.ts'

// Tudo que o app guarda no navegador. As datas são textos ISO.

export type Carimbos = { id: string; criadoEm: string; atualizadoEm: string }

/** Campos comuns a tudo que a pessoa pode criar e editar. */
export type Base = Carimbos & {
  /** Última vez que EU salvei. null = está como veio do arquivo. */
  editadoEm: string | null
  /** Título normalizado que o item tinha no arquivo. null = criado por mim.
      Serve para reconhecer o item numa nova importação, mesmo se eu
      tiver mudado o título. */
  chaveArquivo: string | null
  /** De onde veio: "Manual", "Caso real"... ou "Eu". */
  origem: string
  somenteLeitura: boolean
}

/** Ponto de partida de um item criado por mim. O id e as datas saem ao salvar. */
export function baseNova(): Base {
  return {
    id: '',
    criadoEm: '',
    atualizadoEm: '',
    editadoEm: null,
    chaveArquivo: null,
    origem: 'Eu',
    somenteLeitura: false,
  }
}

export type ItemCola = Base & {
  categoria: string
  titulo: string
  tela: string
  passos: string[]
  cuidados: string
  fiscal: boolean
  tags: string[]
}

export type Rejeicao = Base & {
  codigo: string
  mensagem: string
  causa: string
  orientacao: string
  /** "NF-e", "NFC-e", "outro" ou vazio. */
  tipo: string
  fiscal: boolean
}

export type MensagemSistema = Base & {
  mensagem: string
  onde: string
  causa: string
  acao: string
}

export type MensagemWhatsapp = Base & {
  titulo: string
  texto: string
  fixa: boolean
  /** Texto do arquivo, para o botão "Restaurar original". */
  textoOriginal: string | null
  usos: number
}

export type Link = Base & {
  nome: string
  url: string
  grupo: string
  nota: string
  ordem: number
}

export type Anotacao = Base & {
  titulo: string
  texto: string
  tags: string[]
  fixada: boolean
}

export type ModeloChamada = Base & { nome: string; formulario: FormularioChamada }

export type DonoFoto = 'cola' | 'rejeicoes' | 'anotacoes'
export type Foto = Carimbos & { donoTipo: DonoFoto; donoId: string; imagem: Blob }

/** Partes do conteúdo que são só de consulta: vão inteiras para o "meta". */
export type Referencia = {
  chamada: ConteudoChamada
  plantao: ConteudoPlantao
  telas: { codigo: string; nome: string; tipo: string; obs: string }[]
  telas_nao_mexer: string
  funcoes: { codigo: string; nome: string; tela: string; obs: string }[]
  pdv_codigos: { codigo: string; funcao: string }[]
  pdv_observacoes: string[]
  glossario: { termo: string; definicao: string }[]
  casos: { id?: string; titulo: string; licao: string; fiscal: boolean }[]
}
export type ChaveReferencia = keyof Referencia

export type UltimaImportacao = { arquivo: string; geradoEm: string }

/** Fatos deste navegador. Não entram no backup. */
export type MetaLocal = {
  ultimoBackup: true
  ultimaImportacao: UltimaImportacao
  /** Backup feito sozinho antes da última importação, para poder voltar atrás. */
  copiaAntes: Blob
}

type ValoresMeta = Referencia & MetaLocal
/** Registro do "meta": o id diz qual é o formato do valor. */
export type RegistroMetaDe<K extends keyof ValoresMeta> = Carimbos & { id: K; valor: ValoresMeta[K] }
export type RegistroReferencia = { [K in ChaveReferencia]: RegistroMetaDe<K> }[ChaveReferencia]
export type RegistroMeta = { [K in keyof ValoresMeta]: RegistroMetaDe<K> }[keyof ValoresMeta]

/** Listas que a pessoa pode editar, uma por store do banco. */
export type Listas = {
  cola: ItemCola[]
  rejeicoes: Rejeicao[]
  mensagensSistema: MensagemSistema[]
  whatsapp: MensagemWhatsapp[]
  links: Link[]
  anotacoes: Anotacao[]
  chamadasModelos: ModeloChamada[]
}
export type NomeLista = keyof Listas
export type RegistroDe<N extends NomeLista> = Listas[N][number]

export const NOMES_LISTAS: readonly NomeLista[] = [
  'cola',
  'rejeicoes',
  'mensagensSistema',
  'whatsapp',
  'links',
  'anotacoes',
  'chamadasModelos',
]

/** Os grupos grandes da Cola. "sem" = nenhum serviu. */
export type Grupo = 'atendimento' | 'rotinas' | 'estudar' | 'sem'

/** Escolhas de organização da Cola. Guardadas à parte, sem mexer nos itens. */
export type Preferencias = {
  /** Ids dos itens com estrela. */
  favoritos: string[]
  /** Só as categorias que eu corrigi: { nome da categoria: grupo }. */
  grupos: Record<string, Grupo>
}

/** O que entra em uma importação ou backup. */
export type Dados = Listas & {
  fotos: Foto[]
  referencia: RegistroReferencia[]
  /** null = o arquivo não tem esta parte (conteúdo inicial ou backup antigo). */
  preferencias: Preferencias | null
}

/** Cada parte de um arquivo, na ordem em que a tela de importação mostra. */
export const SECOES = [
  'cola',
  'telas',
  'funcoes',
  'pdv_codigos',
  'glossario',
  'casos',
  'rejeicoes',
  'mensagensSistema',
  'whatsapp',
  'chamada',
  'plantao',
  'telas_nao_mexer',
  'pdv_observacoes',
  'links',
  'anotacoes',
  'chamadasModelos',
  'fotos',
  'favoritos',
  'grupos',
] as const satisfies readonly (NomeLista | ChaveReferencia | 'fotos' | keyof Preferencias)[]
export type Secao = (typeof SECOES)[number]

export function dadosVazios(): Dados {
  return {
    cola: [],
    rejeicoes: [],
    mensagensSistema: [],
    whatsapp: [],
    links: [],
    anotacoes: [],
    chamadasModelos: [],
    fotos: [],
    referencia: [],
    preferencias: null,
  }
}

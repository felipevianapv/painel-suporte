import {
  type Base,
  type ChaveReferencia,
  type Dados,
  dadosVazios,
  type DonoFoto,
  type NomeLista,
  NOMES_LISTAS,
  type Referencia,
  type RegistroDe,
  type RegistroReferencia,
} from '../db/tipos.ts'
import { textoParaImagem } from './imagemTexto.ts'
import type { Horarios, NoMotivo } from './conteudo.ts'
import { chaveDoItem, type TipoArquivo } from './mesclarConteudo.ts'
import { FORMULARIO_VAZIO, type FormularioChamada } from './montarChamada.ts'

export const FORMATO_CONTEUDO = 'painel-suporte-conteudo'
export const FORMATO_BACKUP = 'painel-suporte-backup'
export const VERSAO_ARQUIVO = 1

export type ArquivoLido = {
  tipo: TipoArquivo
  geradoEm: string
  dados: Dados
  /** O que não deu para aproveitar, em português simples. */
  problemas: string[]
}

/** Erro com mensagem pronta para mostrar na tela. */
export class ErroArquivo extends Error {}

type Objeto = Record<string, unknown>

function ehObjeto(valor: unknown): valor is Objeto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

// Os leitores abaixo nunca confiam no arquivo: valor de tipo errado vira vazio.
function texto(valor: unknown): string {
  if (typeof valor === 'string') return valor
  if (typeof valor === 'number') return String(valor)
  if (Array.isArray(valor)) return valor.map(texto).filter(Boolean).join('\n')
  return ''
}

function textos(valor: unknown): string[] {
  const lista = Array.isArray(valor) ? valor : [valor]
  return lista.map(texto).filter(Boolean)
}

function objetos(valor: unknown): Objeto[] {
  return Array.isArray(valor) ? valor.filter(ehObjeto) : []
}

function umDe<T extends string>(valor: unknown, opcoes: readonly T[]): T | null {
  return opcoes.find((opcao) => opcao === valor) ?? null
}

export function ehUrlSegura(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(url)
}

function lerFormulario(valor: unknown): FormularioChamada {
  const o = ehObjeto(valor) ? valor : {}
  return {
    ...FORMULARIO_VAZIO,
    tipoFrase: umDe(o.tipoFrase, ['SOLICITOU', 'RELATOU']),
    assuntoPdv: o.assuntoPdv === true,
    pedido: texto(o.pedido),
    oQueFiz: texto(o.oQueFiz),
    tipoSolucao: umDe(o.tipoSolucao, ['AUXILIADO', 'ORIENTADO', 'RESOLVIDO', 'REALIZADA']),
    fiscal: o.fiscal === true,
    instalacaoFeitaPorMim: o.instalacaoFeitaPorMim === true,
    motivo: texto(o.motivo),
  }
}

// Como ler cada tipo de item. null = falta o principal, não dá para usar.
const LER_ITEM: { [N in NomeLista]: (o: Objeto, base: Base) => RegistroDe<N> | null } = {
  cola: (o, base) =>
    texto(o.titulo)
      ? {
          ...base,
          categoria: texto(o.categoria),
          titulo: texto(o.titulo),
          tela: texto(o.tela),
          passos: textos(o.passos),
          cuidados: texto(o.cuidados),
          fiscal: o.fiscal === true,
          tags: textos(o.tags),
        }
      : null,
  rejeicoes: (o, base) =>
    texto(o.codigo) || texto(o.mensagem)
      ? {
          ...base,
          codigo: texto(o.codigo),
          mensagem: texto(o.mensagem),
          causa: texto(o.causa),
          orientacao: texto(o.orientacao),
          tipo: texto(o.tipo),
          fiscal: o.fiscal === true,
        }
      : null,
  mensagensSistema: (o, base) =>
    texto(o.mensagem)
      ? {
          ...base,
          mensagem: texto(o.mensagem),
          onde: texto(o.onde),
          causa: texto(o.causa),
          acao: texto(o.acao),
        }
      : null,
  whatsapp: (o, base) =>
    texto(o.texto)
      ? {
          ...base,
          titulo: texto(o.titulo),
          texto: texto(o.texto),
          fixa: o.fixa === true,
          textoOriginal: typeof o.textoOriginal === 'string' ? o.textoOriginal : null,
          usos: typeof o.usos === 'number' && o.usos > 0 ? Math.floor(o.usos) : 0,
        }
      : null,
  links: (o, base) =>
    ehUrlSegura(texto(o.url))
      ? {
          ...base,
          nome: texto(o.nome) || texto(o.url),
          url: texto(o.url),
          grupo: texto(o.grupo),
          nota: texto(o.nota),
          ordem: typeof o.ordem === 'number' ? o.ordem : 0,
        }
      : null,
  anotacoes: (o, base) =>
    texto(o.titulo) || texto(o.texto)
      ? {
          ...base,
          titulo: texto(o.titulo),
          texto: texto(o.texto),
          tags: textos(o.tags),
          fixada: o.fixada === true,
        }
      : null,
  chamadasModelos: (o, base) =>
    texto(o.nome) ? { ...base, nome: texto(o.nome), formulario: lerFormulario(o.formulario) } : null,
}

const HORA = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/

function lerHorarios(valor: unknown): Horarios {
  if (!Array.isArray(valor)) throw new ErroArquivo('horário fora do formato')
  return valor.map((par: unknown): [string, string] => {
    const [inicio, fim] = textos(par)
    if (!HORA.test(inicio) || !HORA.test(fim) || inicio >= fim) {
      throw new ErroArquivo('horário fora do formato')
    }
    return [inicio, fim]
  })
}

function lerNos(valor: unknown): NoMotivo[] {
  if (!Array.isArray(valor)) return []
  return valor.flatMap((no: unknown): NoMotivo[] => {
    if (typeof no === 'string') return [no]
    if (ehObjeto(no) && texto(no.nome)) return [{ nome: texto(no.nome), filhos: lerNos(no.filhos) }]
    return []
  })
}

const LER_REFERENCIA: { [K in ChaveReferencia]: (valor: unknown) => Referencia[K] } = {
  chamada: (valor) => {
    if (!ehObjeto(valor)) throw new ErroArquivo('fora do formato')
    const padrao = ehObjeto(valor.campos_padrao) ? valor.campos_padrao : {}
    return {
      campos_padrao: {
        status: texto(padrao.status),
        tipo_chamada: texto(padrao.tipo_chamada),
        tipo_atendimento: texto(padrao.tipo_atendimento),
        processo: texto(padrao.processo),
      },
      regras: textos(valor.regras),
      arvore_motivo: lerNos(valor.arvore_motivo),
      atalhos_motivo: objetos(valor.atalhos_motivo).map((o) => ({
        situacao: texto(o.situacao),
        motivo: texto(o.motivo),
      })),
      exemplos: objetos(valor.exemplos).map((o) => ({
        descricao: texto(o.descricao),
        solucao: texto(o.solucao),
        motivo: texto(o.motivo),
      })),
    }
  },
  plantao: (valor) => {
    if (!ehObjeto(valor) || !ehObjeto(valor.expediente) || !ehObjeto(valor.plantao)) {
      throw new ErroArquivo('fora do formato')
    }
    const { expediente, plantao } = valor
    return {
      expediente: { seg_sex: lerHorarios(expediente.seg_sex), sab: lerHorarios(expediente.sab) },
      plantao: {
        seg_sex: lerHorarios(plantao.seg_sex),
        sab: lerHorarios(plantao.sab),
        dom_feriado: lerHorarios(plantao.dom_feriado),
      },
      observacao_horario_hetosoft: texto(valor.observacao_horario_hetosoft),
      regras: textos(valor.regras),
    }
  },
  telas: (valor) =>
    objetos(valor).map((o) => ({
      codigo: texto(o.codigo),
      nome: texto(o.nome),
      tipo: texto(o.tipo),
      obs: texto(o.obs),
    })),
  telas_nao_mexer: texto,
  funcoes: (valor) =>
    objetos(valor).map((o) => ({
      codigo: texto(o.codigo),
      nome: texto(o.nome),
      tela: texto(o.tela),
      obs: texto(o.obs),
    })),
  pdv_codigos: (valor) =>
    objetos(valor).map((o) => ({ codigo: texto(o.codigo), funcao: texto(o.funcao) })),
  pdv_observacoes: textos,
  glossario: (valor) =>
    objetos(valor).map((o) => ({ termo: texto(o.termo), definicao: texto(o.definicao) })),
  casos: (valor) =>
    objetos(valor).map((o) => ({
      titulo: texto(o.titulo),
      licao: texto(o.licao),
      fiscal: o.fiscal === true,
    })),
}

// No arquivo de conteúdo, duas listas têm nome diferente do store.
const NOME_NO_CONTEUDO: Partial<Record<NomeLista, string>> = {
  mensagensSistema: 'mensagens_sistema',
  whatsapp: 'mensagens_whatsapp',
}

/** Confere o arquivo escolhido e transforma no formato do banco. */
export function lerArquivo(conteudo: string, agora: string): ArquivoLido {
  let json: unknown
  try {
    json = JSON.parse(conteudo.replace(/^\uFEFF/, ''))
  } catch {
    throw new ErroArquivo('Este arquivo não é um JSON válido. Ele pode estar cortado ou ser outro arquivo.')
  }

  const formato = ehObjeto(json) ? json.formato : null
  if (!ehObjeto(json) || (formato !== FORMATO_CONTEUDO && formato !== FORMATO_BACKUP)) {
    throw new ErroArquivo(
      'Este arquivo não é do painel. Escolha o conteudo-privado.json ou um backup exportado aqui.',
    )
  }
  if (typeof json.versao === 'number' && json.versao > VERSAO_ARQUIVO) {
    throw new ErroArquivo('Este arquivo é de uma versão mais nova do painel. Atualize o painel antes.')
  }

  const ehBackup = formato === FORMATO_BACKUP
  if (ehBackup && !ehObjeto(json.dados)) throw new ErroArquivo('Este backup está incompleto.')
  const raiz = ehBackup && ehObjeto(json.dados) ? json.dados : json

  const dados = dadosVazios()
  const problemas: string[] = []

  function data(valor: unknown): string {
    return typeof valor === 'string' && !Number.isNaN(Date.parse(valor)) ? valor : agora
  }

  function lerBase(o: Objeto): Base {
    return {
      id: texto(o.id),
      criadoEm: ehBackup ? data(o.criadoEm) : agora,
      atualizadoEm: ehBackup ? data(o.atualizadoEm) : agora,
      editadoEm: ehBackup && typeof o.editadoEm === 'string' ? data(o.editadoEm) : null,
      chaveArquivo: ehBackup && typeof o.chaveArquivo === 'string' ? o.chaveArquivo : null,
      origem: texto(o.origem) || (ehBackup ? 'Eu' : 'Arquivo'),
      somenteLeitura: false,
    }
  }

  function lerLista<N extends NomeLista>(lista: N): RegistroDe<N>[] {
    const nome = ehBackup ? lista : (NOME_NO_CONTEUDO[lista] ?? lista)
    const bruto = raiz[nome]
    if (bruto === undefined) return []
    if (!Array.isArray(bruto)) {
      problemas.push(`"${nome}" não é uma lista e foi ignorado.`)
      return []
    }

    const lidos: RegistroDe<N>[] = []
    let ignorados = 0
    for (const o of bruto as unknown[]) {
      const item = ehObjeto(o) ? LER_ITEM[lista](o, lerBase(o)) : null
      if (item) lidos.push(ehBackup ? item : marcarDoArquivo(lista, item))
      else ignorados++
    }
    if (ignorados > 0) problemas.push(ficaramDeFora(ignorados, `em "${nome}"`))
    return lidos
  }

  function preencher<N extends NomeLista>(destino: Record<N, RegistroDe<N>[]>, lista: N) {
    destino[lista] = lerLista(lista)
  }
  NOMES_LISTAS.forEach((lista) => preencher(dados, lista))

  const referencia = ehBackup && ehObjeto(raiz.referencia) ? raiz.referencia : raiz
  for (const chave of Object.keys(LER_REFERENCIA) as ChaveReferencia[]) {
    const guardado = referencia[chave]
    if (guardado === undefined) continue
    const registro = ehBackup && ehObjeto(guardado) ? guardado : { valor: guardado }
    try {
      dados.referencia.push({
        id: chave,
        valor: LER_REFERENCIA[chave](registro.valor),
        criadoEm: data(registro.criadoEm),
        atualizadoEm: data(registro.atualizadoEm),
      } as RegistroReferencia)
    } catch (erro) {
      const motivo = erro instanceof ErroArquivo ? erro.message : 'fora do formato'
      problemas.push(`"${chave}": ${motivo}. Esta parte foi ignorada.`)
    }
  }

  if (ehBackup) {
    let ignoradas = 0
    for (const o of objetos(raiz.fotos)) {
      const donoTipo = umDe<DonoFoto>(o.donoTipo, ['cola', 'rejeicoes', 'anotacoes'])
      const imagem = textoParaImagem(texto(o.imagem))
      const [id, donoId] = [texto(o.id), texto(o.donoId)]
      if (donoTipo && imagem && id && donoId) {
        const { criadoEm, atualizadoEm } = lerBase(o)
        dados.fotos.push({ id, donoTipo, donoId, imagem, criadoEm, atualizadoEm })
      } else ignoradas++
    }
    if (ignoradas > 0) problemas.push(ficaramDeFora(ignoradas, 'nas fotos'))
  }

  return {
    tipo: ehBackup ? 'backup' : 'conteudo',
    geradoEm: texto(ehBackup ? json.exportado_em : json.gerado_em),
    dados,
    problemas,
  }
}

function ficaramDeFora(quantos: number, onde: string): string {
  return quantos === 1
    ? `1 item ${onde} ficou de fora: falta o campo principal ou ele é inválido.`
    : `${quantos} itens ${onde} ficaram de fora: falta o campo principal ou ele é inválido.`
}

function marcarDoArquivo<N extends NomeLista>(lista: N, item: RegistroDe<N>): RegistroDe<N> {
  const marcado = { ...item, chaveArquivo: chaveDoItem(lista, item) }
  return 'textoOriginal' in marcado ? { ...marcado, textoOriginal: marcado.texto } : marcado
}

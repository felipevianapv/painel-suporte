import type { CamposPadrao, ExemploChamada } from './conteudo.ts'
import { normalizarChamada } from './normalizarChamada.ts'

export type TipoFrase = 'SOLICITOU' | 'RELATOU'
export type TipoSolucao = 'AUXILIADO' | 'ORIENTADO' | 'RESOLVIDO' | 'REALIZADA'

export type FormularioChamada = {
  tipoFrase: TipoFrase | null
  assuntoPdv: boolean
  pedido: string
  oQueFiz: string
  tipoSolucao: TipoSolucao | null
  fiscal: boolean
  instalacaoFeitaPorMim: boolean
  motivo: string
}

export type CampoObrigatorio = 'motivo' | 'tipoFrase' | 'pedido' | 'tipoSolucao' | 'oQueFiz'

export type ChamadaMontada = {
  /** null = ainda falta preencher alguma coisa. */
  motivo: string | null
  descricao: string | null
  solucao: string | null
  faltando: CampoObrigatorio[]
  avisos: string[]
}

export const FORMULARIO_VAZIO: FormularioChamada = {
  tipoFrase: null,
  assuntoPdv: false,
  pedido: '',
  oQueFiz: '',
  tipoSolucao: null,
  fiscal: false,
  instalacaoFeitaPorMim: false,
  motivo: '',
}

export const CAMPOS_PADRAO: CamposPadrao = {
  status: 'SUPORTE - FINALIZADO',
  tipo_chamada: 'DUVIDA',
  tipo_atendimento: 'ACESSO REMOTO',
  processo: '100%',
}

export const MOTIVO_FISCAL = '01 SOL.NET > 09 FISCAIS'
/** Única exceção que passa de 09 FISCAIS: problema fiscal no SPED. */
export const MOTIVO_FISCAL_SPED = `${MOTIVO_FISCAL} > 05 GERAR SPED`
/** Cliente que só pede o arquivo do SPED. Não é fiscal. */
export const MOTIVO_SPED = '01 SOL.NET > 01 DUVIDAS > 06 SPED FISCAL'

const INICIO_SOLUCAO: Record<TipoSolucao, string> = {
  AUXILIADO: 'CLIENTE AUXILIADO EM COMO',
  ORIENTADO: 'CLIENTE ORIENTADO',
  RESOLVIDO: 'RESOLVIDO',
  REALIZADA: 'REALIZADA',
}

const VIA_ACESSO_REMOTO = /[\s,]*\bVIA ACESSO REMOTO\b/g

function ehMotivoFiscal(motivo: string): boolean {
  return /\bFISCAIS\b|CORRECAO FISCAL/.test(normalizarChamada(motivo))
}

/** Reduz qualquer motivo fiscal a um dos dois permitidos. */
function pararEmFiscais(motivo: string): string {
  const ehSped = /\bFISCAIS\b.*\bGERAR SPED\b/.test(normalizarChamada(motivo))
  return ehSped ? MOTIVO_FISCAL_SPED : MOTIVO_FISCAL
}

/** Tira observações entre parênteses, que são lembretes e não o motivo. */
export function semObservacao(texto: string): string {
  return texto.replace(/\s*\([^)]*\)/g, '').trim()
}

/** Troca o motivo. Motivo fiscal marca "É fiscal" e não passa de 09 FISCAIS. */
export function comMotivo(form: FormularioChamada, texto: string): FormularioChamada {
  const motivo = semObservacao(texto)
  if (ehMotivoFiscal(motivo)) return { ...form, fiscal: true, motivo: pararEmFiscais(motivo) }
  return { ...form, motivo }
}

export function comFiscal(form: FormularioChamada, fiscal: boolean): FormularioChamada {
  return { ...form, fiscal, motivo: fiscal ? MOTIVO_FISCAL : '' }
}

/** Quem instala é o técnico, então "AUXILIADO" não vale nesse caso. */
export function comInstalacao(form: FormularioChamada, feita: boolean): FormularioChamada {
  const perdeTipo = feita && form.tipoSolucao === 'AUXILIADO'
  return {
    ...form,
    instalacaoFeitaPorMim: feita,
    tipoSolucao: perdeTipo ? null : form.tipoSolucao,
  }
}

/** Aplica as regras do texto. Nunca completa o que ficou em branco. */
export function montarChamada(form: FormularioChamada): ChamadaMontada {
  const avisos: string[] = []

  function limpar(texto: string): string {
    const pronto = normalizarChamada(texto).replace(/\s+/g, ' ').trim()
    const semRemoto = pronto.replace(VIA_ACESSO_REMOTO, '').trim()
    if (semRemoto !== pronto) avisos.push('Tirei "via acesso remoto" do texto, que não se usa na chamada.')
    return semRemoto
  }

  const pedido = limpar(form.pedido)
  const oQueFiz = limpar(form.oQueFiz)
  const motivoDigitado = limpar(form.motivo)
  const motivoFiscal = form.fiscal || ehMotivoFiscal(motivoDigitado)
  const motivo = motivoFiscal ? pararEmFiscais(motivoDigitado) : motivoDigitado
  const { tipoFrase } = form
  const tipoSolucao =
    form.instalacaoFeitaPorMim && form.tipoSolucao === 'AUXILIADO' ? null : form.tipoSolucao

  if (form.fiscal && !/\bCONTABILIDADE\b/.test(oQueFiz)) {
    avisos.push('Chamada fiscal: a solução deve dizer que o cliente foi orientado a verificar com a contabilidade.')
  }
  if (form.fiscal && /\bSPED\b/.test(pedido)) {
    avisos.push(
      `Se o cliente só quer o arquivo do SPED, não é fiscal: desmarque "É fiscal" e use ${MOTIVO_SPED}.`,
    )
  }
  if (motivoFiscal && !form.fiscal) {
    avisos.push(`Esse motivo é fiscal, então parei em ${motivo}. Marque também "É fiscal".`)
  }

  const faltando: CampoObrigatorio[] = []
  if (!tipoFrase) faltando.push('tipoFrase')
  if (!pedido) faltando.push('pedido')
  if (!tipoSolucao) faltando.push('tipoSolucao')
  if (!oQueFiz) faltando.push('oQueFiz')
  if (!motivo) faltando.push('motivo')

  const sistema = form.assuntoPdv ? 'SOL.NET_PDV' : 'SOL.NET'
  return {
    motivo: motivo || null,
    descricao: tipoFrase && pedido ? `${sistema} - CLIENTE ${tipoFrase} ${pedido}` : null,
    solucao: tipoSolucao && oQueFiz ? `${INICIO_SOLUCAO[tipoSolucao]} ${oQueFiz}` : null,
    faltando,
    avisos: [...new Set(avisos)],
  }
}

/** Caminho contrário: separa um exemplo pronto nos campos do formulário. */
export function formularioDoExemplo(exemplo: ExemploChamada): FormularioChamada {
  const descricao = normalizarChamada(exemplo.descricao)
  const solucao = normalizarChamada(exemplo.solucao)
  const [, sistema, frase, pedido] =
    /^(SOL\.NET(?:_PDV)?) - CLIENTE (SOLICITOU|RELATOU) (.*)$/s.exec(descricao) ?? []
  const [, inicio, oQueFiz] =
    /^(CLIENTE AUXILIAD[OA](?:\(A\))?(?: EM COMO)?|CLIENTE ORIENTAD[OA]|RESOLVIDO|REALIZADA) (.*)$/s.exec(
      solucao,
    ) ?? []

  let tipoSolucao: TipoSolucao | null = null
  if (inicio?.includes('AUXILIAD')) tipoSolucao = 'AUXILIADO'
  else if (inicio?.includes('ORIENTAD')) tipoSolucao = 'ORIENTADO'
  else if (inicio === 'RESOLVIDO' || inicio === 'REALIZADA') tipoSolucao = inicio

  const form: FormularioChamada = {
    ...FORMULARIO_VAZIO,
    tipoFrase: frase === 'SOLICITOU' || frase === 'RELATOU' ? frase : null,
    assuntoPdv: sistema === 'SOL.NET_PDV',
    // Texto fora do padrão vai inteiro para o campo, para nada se perder.
    pedido: pedido ?? descricao,
    oQueFiz: oQueFiz ?? solucao,
    tipoSolucao,
  }
  return comMotivo(form, exemplo.motivo)
}

/** O formulário está como veio, sem nada preenchido? */
export function estaEmBranco(form: FormularioChamada): boolean {
  return (Object.keys(form) as (keyof FormularioChamada)[]).every(
    (campo) => form[campo] === FORMULARIO_VAZIO[campo],
  )
}

/**
 * Começa a chamada de um erro de nota. Se o erro não é fiscal, a solução fica
 * em branco, porque o que foi feito só quem atendeu sabe.
 */
export function formularioDaRejeicao(erro: {
  codigo: string
  mensagem: string
  tipo: string
  fiscal: boolean
}): FormularioChamada {
  const rejeicao = ['rejeição', erro.codigo].filter(Boolean).join(' ')
  const nota = erro.tipo === 'NF-e' || erro.tipo === 'NFC-e' ? ` na ${erro.tipo}` : ''
  const form: FormularioChamada = {
    ...FORMULARIO_VAZIO,
    tipoFrase: 'RELATOU',
    pedido: [`${rejeicao}${nota}`, erro.mensagem].filter(Boolean).join(', '),
  }
  if (!erro.fiscal) return form
  return {
    ...comFiscal(form, true),
    tipoSolucao: 'ORIENTADO',
    oQueFiz: `a verificar a ${rejeicao} com a contabilidade`,
  }
}

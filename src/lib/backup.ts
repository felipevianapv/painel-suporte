import type { Dados } from '../db/tipos.ts'
import { lugarDe } from './endereco.ts'
import { FORMATO_BACKUP, VERSAO_ARQUIVO } from './lerArquivo.ts'
import { imagemParaTexto } from './imagemTexto.ts'
import { FUSO_CUIABA } from './relogio.ts'

const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_CUIABA })

const formatoHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_CUIABA,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

const horaDe = (data: Date) => formatoHora.format(data).replace(/\D/g, '')

/** "backup-site-2026-12-23-2113.json": de onde veio, dia e hora. */
export function nomeDoBackup(data: Date, endereco: string): string {
  const hora = horaDe(data).slice(0, 4)
  return `backup-${lugarDe(endereco)}-${formatoDia.format(data)}-${hora}.json`
}

/** O automático tem também os segundos, para um não ficar no lugar do outro. */
export function nomeDaCopia(data: Date, endereco: string): string {
  return `backup-${lugarDe(endereco)}-antes-de-importar-${formatoDia.format(data)}-${horaDe(data)}.json`
}

/** Monta o arquivo de backup, com as fotos em texto (base64) dentro. */
export async function montarBackup(dados: Dados, data: Date, endereco: string): Promise<Blob> {
  const { fotos, referencia, preferencias, ...listas } = dados
  const fotosEmTexto = await Promise.all(
    fotos.map(async (foto) => ({ ...foto, imagem: await imagemParaTexto(foto.imagem) })),
  )
  const arquivo = {
    formato: FORMATO_BACKUP,
    versao: VERSAO_ARQUIVO,
    exportado_em: data.toISOString(),
    endereco,
    aviso: 'Contém conteúdo da empresa e anotações pessoais. Não publicar nem subir para o GitHub.',
    dados: {
      ...listas,
      fotos: fotosEmTexto,
      referencia: Object.fromEntries(referencia.map((registro) => [registro.id, registro])),
      ...(preferencias && { preferencias }),
    },
  }
  return new Blob([JSON.stringify(arquivo)], { type: 'application/json' })
}

/** Entrega o arquivo pelo download normal do navegador. */
export function baixar(arquivo: Blob, nome: string): void {
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  // Um tempo de folga para o navegador começar a baixar antes de soltar a memória.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

import type { Dados } from '../db/tipos.ts'
import { FORMATO_BACKUP, VERSAO_ARQUIVO } from './lerArquivo.ts'
import { imagemParaTexto } from './imagemTexto.ts'
import { FUSO_CUIABA } from './relogio.ts'

const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_CUIABA })

export function nomeDoBackup(data: Date): string {
  return `backup-${formatoDia.format(data)}.json`
}

const formatoHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_CUIABA,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

/** Nome do backup automático. Tem a hora para um não ficar no lugar do outro. */
export function nomeDaCopia(data: Date): string {
  const hora = formatoHora.format(data).replace(/\D/g, '')
  return `backup-antes-de-importar-${formatoDia.format(data)}-${hora}.json`
}

/** Monta o arquivo de backup, com as fotos em texto (base64) dentro. */
export async function montarBackup(dados: Dados, data: Date): Promise<Blob> {
  const { fotos, referencia, ...listas } = dados
  const fotosEmTexto = await Promise.all(
    fotos.map(async (foto) => ({ ...foto, imagem: await imagemParaTexto(foto.imagem) })),
  )
  const arquivo = {
    formato: FORMATO_BACKUP,
    versao: VERSAO_ARQUIVO,
    exportado_em: data.toISOString(),
    aviso: 'Contém conteúdo da empresa e anotações pessoais. Não publicar nem subir para o GitHub.',
    dados: {
      ...listas,
      fotos: fotosEmTexto,
      referencia: Object.fromEntries(referencia.map((registro) => [registro.id, registro])),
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

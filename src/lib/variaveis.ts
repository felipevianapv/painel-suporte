// Variáveis no texto das mensagens: "oi {nome}, às {hora} eu te chamo".
const VARIAVEL = /\{([\p{L}\d_ ]+)\}/gu

/** Nomes das variáveis do texto, sem repetir e na ordem em que aparecem. */
export function extrairVariaveis(texto: string): string[] {
  return [...new Set([...texto.matchAll(VARIAVEL)].map(([, nome]) => nome.trim()))]
}

export function preencherVariaveis(texto: string, valores: Record<string, string>): string {
  return texto.replace(VARIAVEL, (original, nome: string) => valores[nome.trim()] ?? original)
}

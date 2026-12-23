export type TipoDadoSensivel = 'chave-nota' | 'cnpj' | 'cpf' | 'celular' | 'acesso-remoto'

export const NOME_DADO_SENSIVEL: Record<TipoDadoSensivel, string> = {
  'chave-nota': 'chave de acesso de nota',
  cnpj: 'CNPJ',
  cpf: 'CPF',
  celular: 'celular com DDD',
  'acesso-remoto': 'ID de acesso remoto',
}

// (?<!\d) e (?!\d) garantem que o número não é pedaço de outro maior.
const PADROES: [TipoDadoSensivel, RegExp][] = [
  // 44 dígitos, juntos ou em blocos de 4 como vem impresso na nota.
  ['chave-nota', /(?<!\d)(?:\d{4} ?){10}\d{4}(?!\d)/],
  // 00.000.000/0000-00 ou 14 dígitos seguidos.
  ['cnpj', /(?<!\d)(?:\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|\d{14})(?!\d)/],
  // 000.000.000-00 ou 11 dígitos seguidos. Um celular sem pontuação também tem
  // 11 dígitos: nesse caso aparecem os dois tipos, porque não dá para saber.
  ['cpf', /(?<!\d)(?:\d{3}\.\d{3}\.\d{3}-\d{2}|\d{11})(?!\d)/],
  // DDD + 9 + 8 dígitos, com ou sem +55, parênteses, espaços e hífen.
  [
    'celular',
    /(?<!\d)(?:\+?55[ -]?)?(?:\(0?[1-9]{2}\)|0?[1-9]{2})[ -]?9[ .]?\d{4}[ .-]?\d{4}(?!\d)/,
  ],
  // 9 ou 10 dígitos, juntos ou como o AnyDesk mostra: "123 456 789".
  ['acesso-remoto', /(?<!\d ?)(?:\d{9,10}|(?:\d )?\d{3} \d{3} \d{3})(?! ?\d)/],
]

/** Os pedaços do texto que parecem dado de cliente, sem repetir. */
export function trechosSensiveis(texto: string): string[] {
  const achados = PADROES.flatMap(([, padrao]) =>
    [...texto.matchAll(new RegExp(padrao, 'g'))].map(([trecho]) => trecho.trim()),
  )
  return [...new Set(achados)]
}

/** Diz o que no texto parece dado de cliente. Lista vazia = nada suspeito. */
export function detectarDadoSensivel(texto: string): TipoDadoSensivel[] {
  return PADROES.filter(([, padrao]) => padrao.test(texto)).map(([tipo]) => tipo)
}

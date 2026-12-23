/** Tira acentos, til, trema e cedilha: "ação" vira "acao". */
export function semAcento(texto: string): string {
  // O NFD separa a letra do acento ("ã" vira "a" + "~").
  // Depois é só apagar os acentos, que ficam nessa faixa de códigos.
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

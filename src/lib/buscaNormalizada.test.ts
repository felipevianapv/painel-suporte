import { expect, test } from 'vitest'
import { buscaNormalizada } from './buscaNormalizada.ts'

const itens = [
  { titulo: 'Item de teste 1', texto: 'Configuração da impressão', tags: ['papel'] },
  { titulo: 'Item de teste 2', texto: 'Outro texto', tags: ['Balança'] },
  { titulo: 'Item de teste 3', texto: 'Papel e caneta', tags: [] },
]
const buscar = (termo: string) =>
  buscaNormalizada(itens, termo, (i) => [i.titulo, i.texto, ...i.tags]).map((i) => i.titulo.at(-1))

test.each([
  ['ignora acento do item', 'configuracao', ['1']],
  ['ignora acento do termo', 'cánetá', ['3']],
  ['ignora maiúscula', 'OUTRO', ['2']],
  ['procura nas tags', 'balanca', ['2']],
  ['procura no título', 'teste 3', ['3']],
  ['acha em campos diferentes', 'papel', ['1', '3']],
  ['exige todas as palavras, em qualquer ordem', 'papel configuração', ['1']],
  ['não junta o fim de um campo com o começo do outro', '1configuracao', []],
  ['termo vazio devolve tudo', '   ', ['1', '2', '3']],
  ['sem resultado', 'inexistente', []],
])('%s', (_nome, termo, esperado) => {
  expect(buscar(termo)).toEqual(esperado)
})

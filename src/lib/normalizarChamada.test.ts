import { expect, test } from 'vitest'
import { normalizarChamada } from './normalizarChamada.ts'

test.each([
  ['acentos', 'é, à, ô, í, ú', 'E, A, O, I, U'],
  ['cedilha', 'configuração do preço', 'CONFIGURACAO DO PRECO'],
  ['til', 'não emite cupom, botões', 'NAO EMITE CUPOM, BOTOES'],
  ['trema', 'lingüiça', 'LINGUICA'],
  ['acento já separado da letra', 'a\u0301gua', 'AGUA'],
  ['números e pontuação', 'nf-e 123.456/7 (item 1): 50% > 10; ok?', 'NF-E 123.456/7 (ITEM 1): 50% > 10; OK?'],
  ['texto já pronto', 'SOL.NET_PDV - CLIENTE', 'SOL.NET_PDV - CLIENTE'],
  ['vazio', '', ''],
])('%s', (_nome, entrada, esperado) => {
  expect(normalizarChamada(entrada)).toBe(esperado)
})

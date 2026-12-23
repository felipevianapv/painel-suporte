import { expect, test } from 'vitest'
import { detectarDadoSensivel, trechosSensiveis } from './detectarDadoSensivel.ts'

// Números inventados, só com o formato certo.
const CHAVE = '1234'.repeat(11)

test.each([
  ['chave de 44 dígitos', `nota ${CHAVE} rejeitada`, ['chave-nota']],
  ['chave em blocos de 4', CHAVE.match(/.{4}/g)!.join(' '), ['chave-nota']],
  ['CNPJ formatado', 'cnpj 00.000.000/0000-00.', ['cnpj']],
  ['CNPJ só com números', '00000000000000', ['cnpj']],
  ['CPF formatado', 'cpf 000.000.000-00,', ['cpf']],
  ['CPF só com números', '00000000000', ['cpf']],
  ['celular (DD) 9XXXX-XXXX', 'fone (11) 90000-0000', ['celular']],
  ['celular com 9 separado', '11 9 0000-0000', ['celular']],
  ['celular com espaço', '11 90000 0000', ['celular']],
  ['celular com +55', '+55 11 90000-0000', ['celular']],
  ['celular com 55, tudo junto', '5511900000000', ['celular']],
  ['celular com zero no DDD', '(011) 90000-0000', ['celular']],
  ['11 dígitos que servem para os dois', '11900000000', ['cpf', 'celular']],
  ['ID de 9 dígitos', 'id 123456789', ['acesso-remoto']],
  ['ID de 10 dígitos', '1234567890', ['acesso-remoto']],
  ['ID de 9 com espaços', 'anydesk 123 456 789', ['acesso-remoto']],
  ['ID de 10 com espaços', '1 234 567 890', ['acesso-remoto']],
  ['mais de um tipo', '00.000.000/0000-00 e 123456789', ['cnpj', 'acesso-remoto']],
])('avisa: %s', (_nome, texto, esperado) => {
  expect(detectarDadoSensivel(texto)).toEqual(esperado)
})

test.each([
  ['texto comum', 'cliente pediu ajuda na tela 202, função 66'],
  ['rejeição e item', 'rejeicao 938 no item 1'],
  ['NCM, 8 dígitos', '12345678'],
  ['código de barras, 13 dígitos', '7890000000000'],
  ['12 dígitos', '123456789012'],
  ['celular sem DDD', '90000-0000'],
  ['telefone fixo com DDD', '(11) 3000-0000'],
  ['data e hora', '22/12/2026 às 14:00'],
  ['valor em dinheiro', 'R$ 1.234.567,89'],
  ['43 dígitos', CHAVE.slice(1)],
  ['45 dígitos', `${CHAVE}0`],
  ['vazio', ''],
])('não avisa: %s', (_nome, texto) => {
  expect(detectarDadoSensivel(texto)).toEqual([])
})

test('devolve cada trecho suspeito uma vez só', () => {
  const texto = 'cnpj 00.000.000/0000-00, id 123 456 789 e de novo 00.000.000/0000-00'
  expect(trechosSensiveis(texto)).toEqual(['00.000.000/0000-00', '123 456 789'])
})

test('texto comum não tem trecho suspeito', () => {
  expect(trechosSensiveis('tela 702, rejeição 999, dia 31/01/2026')).toEqual([])
})

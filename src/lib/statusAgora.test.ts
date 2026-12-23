import { describe, expect, test } from 'vitest'
import { faixasDoDia, statusAgora } from './statusAgora.ts'

// Semana de 21/12/2026 (segunda) a 27/12/2026 (domingo).
// O "-04:00" fixa o fuso de Cuiabá: o teste não depende do computador.
const DIA = { segunda: 21, terca: 22, sexta: 25, sabado: 26, domingo: 27 }
const em = (dia: keyof typeof DIA, hora: string) => new Date(`2026-12-${DIA[dia]}T${hora}:00-04:00`)

describe('situação nas bordas dos horários', () => {
  test.each([
    ['06:59', 'fora'],
    ['07:00', 'plantao'],
    ['07:59', 'plantao'],
    ['08:00', 'expediente'],
    ['11:59', 'expediente'],
    ['12:00', 'plantao'],
    ['13:59', 'plantao'],
    ['14:00', 'expediente'],
    ['17:59', 'expediente'],
    ['18:00', 'plantao'],
    ['19:59', 'plantao'],
    ['20:00', 'fora'],
  ])('dia útil %s: %s', (hora, esperado) => {
    expect(statusAgora(em('terca', hora), false).situacao).toBe(esperado)
  })

  test.each([
    ['06:59', 'fora'],
    ['07:00', 'plantao'],
    ['08:00', 'plantao'], // cruza com o expediente: vale o plantão
    ['12:00', 'plantao'],
    ['19:59', 'plantao'],
    ['20:00', 'fora'],
  ])('sábado %s: %s', (hora, esperado) => {
    expect(statusAgora(em('sabado', hora), false).situacao).toBe(esperado)
  })

  test.each([
    ['06:59', 'fora'],
    ['07:00', 'plantao'],
    ['11:59', 'plantao'],
    ['12:00', 'fora'],
  ])('domingo e feriado %s: %s', (hora, esperado) => {
    expect(statusAgora(em('domingo', hora), false).situacao).toBe(esperado)
    expect(statusAgora(em('terca', hora), true).situacao).toBe(esperado)
    expect(statusAgora(em('sabado', hora), true).situacao).toBe(esperado)
  })
})

describe('próxima mudança e próximo expediente', () => {
  const resumo = (data: Date, feriado = false) => {
    const { proximaMudanca: m, proximoExpediente: e } = statusAgora(data, feriado)
    return [m && [m.emDias, m.minuto / 60, m.situacao], e && [e.emDias, e.minuto / 60]]
  }

  test.each([
    ['terça 09:00', em('terca', '09:00'), false, [[0, 12, 'plantao'], [0, 14]]],
    ['terça 12:30', em('terca', '12:30'), false, [[0, 14, 'expediente'], [0, 14]]],
    ['terça 21:00', em('terca', '21:00'), false, [[1, 7, 'plantao'], [1, 8]]],
    ['terça 00:00', em('terca', '00:00'), false, [[0, 7, 'plantao'], [0, 8]]],
    ['sexta 19:00 pula o fim de semana', em('sexta', '19:00'), false, [[0, 20, 'fora'], [3, 8]]],
    ['sábado 09:00', em('sabado', '09:00'), false, [[0, 20, 'fora'], [2, 8]]],
    ['domingo 13:00', em('domingo', '13:00'), false, [[1, 7, 'plantao'], [1, 8]]],
    ['feriado na terça', em('terca', '09:00'), true, [[0, 12, 'fora'], [1, 8]]],
  ])('%s', (_nome, data, feriado, esperado) => {
    expect(resumo(data, feriado)).toEqual(esperado)
  })
})

test('usa o dia de Cuiabá, não o do UTC', () => {
  // Em UTC já é quarta 03:59; em Cuiabá ainda é terça 23:59.
  expect(statusAgora(new Date('2026-12-23T03:59:00Z'), false).diaSemana).toBe(2)
  expect(statusAgora(new Date('2026-12-23T04:00:00Z'), false).diaSemana).toBe(3)
})

test('aceita horários vindos do conteúdo importado', () => {
  const horarios = {
    expediente: { seg_sex: [['09:00', '10:30']] as [string, string][], sab: [] },
    plantao: { seg_sex: [], sab: [], dom_feriado: [] },
  }
  expect(faixasDoDia(1, false, horarios)).toEqual([{ inicio: 540, fim: 630, situacao: 'expediente' }])
  expect(statusAgora(em('segunda', '10:30'), false, horarios).situacao).toBe('fora')
})

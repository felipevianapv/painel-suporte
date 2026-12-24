import { describe, expect, test } from 'vitest'
import type { ItemCola } from '../../db/tipos.ts'
import { buscarPorImportancia, prepararBusca } from './buscaCola.ts'
import { grupoDaCategoria, grupoDoItem, palpiteDe } from './grupos.ts'

const item = (id: string, partes: Partial<ItemCola> = {}): ItemCola => ({
  id,
  criadoEm: '',
  atualizadoEm: '',
  editadoEm: null,
  chaveArquivo: null,
  origem: 'Eu',
  somenteLeitura: false,
  categoria: '',
  titulo: id,
  tela: '',
  passos: [],
  cuidados: '',
  fiscal: false,
  tags: [],
  ...partes,
})

describe('grupos', () => {
  test.each([
    ['Venda / PDV', 'atendimento'],
    ['FISCAL', 'atendimento'],
    ['Relatórios', 'atendimento'],
    ['Instalação de PDV', 'rotinas'],
    ['Plantões', 'rotinas'],
    ['Base de conhecimento', 'estudar'],
    ['Manuais', 'estudar'],
    ['Xyz', 'sem'],
    ['', 'sem'],
    // Só vale no começo da palavra.
    ['Revenda', 'sem'],
  ])('palpite de "%s": %s', (categoria, grupo) => {
    expect(palpiteDe(categoria)).toBe(grupo)
  })

  test('a minha escolha vale mais que o palpite', () => {
    expect(grupoDaCategoria('Fiscal', { Fiscal: 'estudar' })).toBe('estudar')
    expect(grupoDaCategoria('constructor', {})).toBe('sem')
  })

  test('manual grande é sempre Estudar', () => {
    const manual = item('m', { categoria: 'Fiscal', passos: Array.from({ length: 11 }, () => 'p') })
    expect(grupoDoItem(manual, { Fiscal: 'rotinas' })).toBe('estudar')
  })
})

describe('busca por importância', () => {
  const itens = prepararBusca([
    item('passo', { passos: ['abrir a emissão'] }),
    item('tag', { tags: ['Emissão'] }),
    item('no meio', { titulo: 'Tela de emissão' }),
    item('começo', { titulo: 'Emissão de nota' }),
    item('igual', { titulo: 'EMISSAO' }),
    item('tela', { titulo: 'Outro', tela: 'Emissão' }),
    item('nada'),
  ])
  const ids = (termo: string) => buscarPorImportancia(itens, termo).map(({ id }) => id)

  test('título e tela primeiro, depois tags, depois passos', () => {
    expect(ids(' emissao ')).toEqual(['igual', 'tela', 'começo', 'no meio', 'tag', 'passo'])
  })

  test('todas as palavras precisam aparecer', () => {
    expect(ids('nota emissão')).toEqual(['começo'])
    expect(ids('emissão inexistente')).toEqual([])
  })
})

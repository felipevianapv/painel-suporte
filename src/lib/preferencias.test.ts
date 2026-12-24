import { describe, expect, test } from 'vitest'
import { type Dados, dadosVazios, type ItemCola, type Preferencias } from '../db/tipos.ts'
import { preverImportacao } from '../features/backup/preverImportacao.ts'
import { lerArquivo } from './lerArquivo.ts'
import { mesclarConteudo, substituirTudo } from './mesclarConteudo.ts'
import { lerPreferenciasDe } from './preferencias.ts'

const DIA = '2026-01-02T12:00:00.000Z'

function item(id: string, titulo = `Item ${id}`): ItemCola {
  return {
    id,
    criadoEm: DIA,
    atualizadoEm: DIA,
    editadoEm: null,
    chaveArquivo: null,
    origem: 'Eu',
    somenteLeitura: false,
    categoria: 'Categoria falsa',
    titulo,
    tela: '',
    passos: ['um'],
    cuidados: '',
    fiscal: false,
    tags: [],
  }
}

const painel = (cola: ItemCola[], preferencias: Preferencias | null): Dados => ({
  ...dadosVazios(),
  cola,
  preferencias,
})

const backup = (dados: Record<string, unknown>) =>
  lerArquivo(JSON.stringify({ formato: 'painel-suporte-backup', versao: 1, exportado_em: DIA, dados }), DIA)

describe('mesclar', () => {
  test('junta os favoritos, e nos grupos fica a escolha daqui', () => {
    const daqui = painel([item('a'), item('b')], { favoritos: ['a'], grupos: { X: 'rotinas' } })
    const arquivo = painel([item('b'), item('c')], {
      favoritos: ['b', 'c'],
      grupos: { X: 'estudar', Y: 'atendimento' },
    })
    const { dados, porSecao } = mesclarConteudo(daqui, arquivo)
    expect(dados.preferencias).toEqual({
      favoritos: ['a', 'b', 'c'],
      grupos: { X: 'rotinas', Y: 'atendimento' },
    })
    expect(porSecao.favoritos.novos).toBe(2)
    expect(porSecao.grupos).toMatchObject({ novos: 1, diferentes: ['X'] })
  })

  test('o favorito acompanha o item que aqui tem outro id, sem repetir', () => {
    // Os dois vieram do mesmo conteúdo inicial, cada um em um navegador.
    const doConteudo = (id: string) => ({ ...item(id), chaveArquivo: 'mesmo titulo' })
    const arquivo = painel([doConteudo('outro')], { favoritos: ['outro'], grupos: {} })
    for (const favoritos of [['meu'], []]) {
      const daqui = painel([doConteudo('meu')], { favoritos, grupos: {} })
      expect(mesclarConteudo(daqui, arquivo).dados.preferencias?.favoritos).toEqual(['meu'])
    }
  })

  test('arquivo sem esta parte não muda nada daqui', () => {
    const preferencias: Preferencias = { favoritos: ['a'], grupos: { X: 'rotinas' } }
    const daqui = painel([item('a')], preferencias)
    expect(mesclarConteudo(daqui, painel([item('c')], null)).dados.preferencias).toEqual(preferencias)
  })
})

describe('substituir tudo', () => {
  const daqui = painel([item('a'), item('b')], { favoritos: ['a', 'b'], grupos: { X: 'rotinas' } })

  test('usa os favoritos e grupos do arquivo', () => {
    const doArquivo: Preferencias = { favoritos: ['c'], grupos: {} }
    expect(substituirTudo(daqui, painel([item('c')], doArquivo)).preferencias).toEqual(doArquivo)
  })

  test('backup antigo: ficam os daqui, menos os de itens que saíram, e a prévia avisa', () => {
    const lido = backup({ cola: [item('a')] })
    expect(lido.problemas).toEqual([])
    expect(lido.dados.preferencias).toBeNull()
    expect(substituirTudo(daqui, lido.dados).preferencias).toEqual({
      favoritos: ['a'],
      grupos: { X: 'rotinas' },
    })
    const linhas = preverImportacao(daqui, lido, 'substituir')
    expect(linhas.find(({ secao }) => secao === 'favoritos')?.efeito).toContain('1 item daqui será apagado')
    expect(linhas.find(({ secao }) => secao === 'grupos')?.tom).not.toBe('perde')
  })
})

describe('ler do arquivo', () => {
  test('formato errado é avisado e ignorado, sem perder os itens', () => {
    const lido = backup({ cola: [item('a')], preferencias: ['x'] })
    expect(lido.dados.cola).toHaveLength(1)
    expect(lido.dados.preferencias).toBeNull()
    expect(lido.secoes.favoritos).toBe('formato')
    expect(lido.problemas).toHaveLength(1)
  })

  test('favorito de item que não existe, repetido ou grupo desconhecido não entram', () => {
    expect(lerPreferenciasDe({ favoritos: ['a', 'a', 3, ''], grupos: { X: 'rotinas', Y: 'nada' } })).toEqual({
      favoritos: ['a'],
      grupos: { X: 'rotinas' },
    })
    const lido = backup({ cola: [item('a')], preferencias: { favoritos: ['a', 'sumiu'], grupos: {} } })
    expect(lido.dados.preferencias?.favoritos).toEqual(['a'])
  })
})

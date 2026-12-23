import { describe, expect, test } from 'vitest'
import { type Anotacao, type Base, type Dados, dadosVazios, type ItemCola } from '../db/tipos.ts'
import { completarIds, mesclarConteudo, normalizarTitulo } from './mesclarConteudo.ts'

const [ONTEM, HOJE, AMANHA] = ['2026-01-01', '2026-01-02', '2026-01-03'].map((d) => `${d}T12:00:00.000Z`)

function base(campos: Partial<Base>): Base {
  return {
    id: '',
    criadoEm: ONTEM,
    atualizadoEm: ONTEM,
    editadoEm: null,
    chaveArquivo: null,
    origem: 'Teste',
    somenteLeitura: false,
    ...campos,
  }
}

/** Item como sai do arquivo de conteúdo. */
function doArquivo(titulo: string, campos: Partial<ItemCola> = {}): ItemCola {
  return {
    ...base({ chaveArquivo: normalizarTitulo(titulo) }),
    categoria: '',
    titulo,
    tela: '',
    passos: [],
    cuidados: '',
    fiscal: false,
    tags: [],
    ...campos,
  }
}
/** Item criado por mim no app. */
const meu = (titulo: string, campos: Partial<ItemCola> = {}) =>
  doArquivo(titulo, { id: 'meu', chaveArquivo: null, editadoEm: ONTEM, origem: 'Eu', ...campos })

const anotacao = (id: string, texto: string, editadoEm = ONTEM): Anotacao => ({
  ...base({ id, editadoEm, atualizadoEm: editadoEm, origem: 'Eu' }),
  titulo: 'Item de teste',
  texto,
  tags: [],
  fixada: false,
})

const com = (partes: Partial<Dados>): Dados => ({ ...dadosVazios(), ...partes })

describe('conteúdo inicial', () => {
  test('banco vazio: tudo entra e quem não tem id ganha um', () => {
    const novo = com({ cola: [doArquivo('Item 1', { id: 'c1' }), doArquivo('Item 2')] })
    const { dados, resumo } = mesclarConteudo(dadosVazios(), novo, 'conteudo')
    expect(resumo).toEqual({ novos: 2, atualizados: 0, mantidos: 0, iguais: 0 })
    expect(dados.cola[0].id).toBe('c1')
    expect(dados.cola[1].id).toMatch(/^[0-9a-f-]{36}$/)
  })

  test('importar duas vezes não duplica, com ou sem id', () => {
    const novo = com({ cola: [doArquivo('Item 1', { id: 'c1' }), doArquivo('Item 2')] })
    const primeira = mesclarConteudo(dadosVazios(), novo, 'conteudo').dados
    const { dados, resumo } = mesclarConteudo(primeira, novo, 'conteudo')
    expect(resumo).toEqual({ novos: 0, atualizados: 0, mantidos: 0, iguais: 2 })
    expect(dados).toEqual(primeira)
  })

  test('atualiza o que veio do arquivo e eu não mexi, mantendo o id', () => {
    const atual = com({ cola: [doArquivo('Item 1', { id: 'c1' })] })
    const novo = com({ cola: [doArquivo('Item 1', { id: 'c1', tela: '100' })] })
    const { dados, resumo } = mesclarConteudo(atual, novo, 'conteudo')
    expect(resumo.atualizados).toBe(1)
    expect(dados.cola).toMatchObject([{ id: 'c1', tela: '100' }])
  })

  test('nunca troca o que eu editei nem o que eu criei', () => {
    const editado = doArquivo('Item 1', { id: 'c1', tela: 'minha', editadoEm: HOJE })
    const atual = com({ cola: [editado, meu('Item 2')] })
    const novo = com({ cola: [doArquivo('Item 1', { id: 'c1' }), doArquivo('ítem  2', { tela: '9' })] })
    const { dados, resumo } = mesclarConteudo(atual, novo, 'conteudo')
    expect(resumo).toEqual({ novos: 0, atualizados: 0, mantidos: 2, iguais: 0 })
    expect(dados).toEqual(atual)
  })

  test('nunca apaga o que não está no arquivo', () => {
    const atual = com({ cola: [meu('Só meu')], anotacoes: [anotacao('a1', 'x')] })
    const { dados } = mesclarConteudo(atual, com({ cola: [doArquivo('Outro')] }), 'conteudo')
    expect(dados.cola.map((i) => i.titulo)).toEqual(['Só meu', 'Outro'])
    expect(dados.anotacoes).toEqual(atual.anotacoes)
  })

  test('reconhece o item mesmo depois de eu mudar o título', () => {
    const renomeado = doArquivo('Título novo', { id: 'x', chaveArquivo: 'item 1', editadoEm: HOJE })
    const { dados } = mesclarConteudo(com({ cola: [renomeado] }), com({ cola: [doArquivo('Item 1')] }), 'conteudo')
    expect(dados.cola).toEqual([renomeado])
  })

  test('itens com título ou id repetido no arquivo não se perdem', () => {
    const novo = com({
      cola: [
        doArquivo('Igual', { id: 'r', tela: '1' }),
        doArquivo('Igual', { id: 'r', tela: '2' }),
        doArquivo('Igual', { tela: '3' }),
      ],
    })
    const primeira = mesclarConteudo(dadosVazios(), novo, 'conteudo').dados
    expect(new Set(primeira.cola.map((i) => i.id)).size).toBe(3)
    const segunda = mesclarConteudo(primeira, novo, 'conteudo').dados
    expect(segunda.cola.map((i) => i.tela)).toEqual(['1', '2', '3'])
  })
})

describe('backup', () => {
  test('dos dois lados editado, vale a edição mais recente', () => {
    const atual = com({ anotacoes: [anotacao('a1', 'velha', ONTEM), anotacao('a2', 'nova', AMANHA)] })
    const novo = com({ anotacoes: [anotacao('a1', 'nova', HOJE), anotacao('a2', 'velha', HOJE)] })
    const { dados } = mesclarConteudo(atual, novo, 'backup')
    expect(dados.anotacoes.map((a) => a.texto)).toEqual(['nova', 'nova'])
  })

  test('minha edição no backup vence o conteúdo importado de novo depois dela', () => {
    const recemImportado = doArquivo('Item 1', { id: 'c1', atualizadoEm: AMANHA })
    const editado = doArquivo('Item 1', { id: 'c1', tela: 'minha', editadoEm: HOJE, atualizadoEm: HOJE })
    const { dados } = mesclarConteudo(com({ cola: [recemImportado] }), com({ cola: [editado] }), 'backup')
    expect(dados.cola[0].tela).toBe('minha')
  })

  test('anotações diferentes com o mesmo título continuam separadas', () => {
    const { dados } = mesclarConteudo(
      com({ anotacoes: [anotacao('a1', 'um')] }),
      com({ anotacoes: [anotacao('a2', 'dois')] }),
      'backup',
    )
    expect(dados.anotacoes).toHaveLength(2)
  })

  test('foto acompanha o item quando ele tem outro id neste navegador', () => {
    const foto = {
      id: 'f1',
      donoTipo: 'cola' as const,
      donoId: 'id-de-la',
      imagem: new Blob(['x']),
      criadoEm: ONTEM,
      atualizadoEm: ONTEM,
    }
    const { dados } = mesclarConteudo(
      com({ cola: [doArquivo('Item 1', { id: 'id-daqui' })] }),
      com({ cola: [doArquivo('Item 1', { id: 'id-de-la' })], fotos: [foto] }),
      'backup',
    )
    expect(dados.cola).toHaveLength(1)
    expect(dados.fotos).toMatchObject([{ id: 'f1', donoId: 'id-daqui' }])
  })

  test('contador de usos nunca diminui', () => {
    const mensagem = (usos: number, texto: string) => ({
      ...base({ id: 'w1', editadoEm: HOJE }),
      titulo: 'Item de teste',
      texto,
      fixa: false,
      textoOriginal: null,
      usos,
    })
    const { dados } = mesclarConteudo(
      com({ whatsapp: [mensagem(7, 'a')] }),
      com({ whatsapp: [{ ...mensagem(2, 'b'), editadoEm: AMANHA }] }),
      'backup',
    )
    expect(dados.whatsapp).toMatchObject([{ texto: 'b', usos: 7 }])
  })
})

test('partes de consulta: do conteúdo vale o arquivo, do backup vale a mais recente', () => {
  const registro = (valor: string, atualizadoEm: string) => ({
    id: 'telas_nao_mexer' as const,
    valor,
    criadoEm: ONTEM,
    atualizadoEm,
  })
  const atual = com({ referencia: [registro('daqui', HOJE)] })
  const antigo = com({ referencia: [registro('arquivo', ONTEM)] })
  expect(mesclarConteudo(atual, antigo, 'conteudo').dados.referencia[0].valor).toBe('arquivo')
  expect(mesclarConteudo(atual, antigo, 'backup').dados.referencia[0].valor).toBe('daqui')
})

test('completarIds dá id a todos sem mudar o resto', () => {
  const [item] = completarIds(com({ cola: [doArquivo('Item 1')] })).cola
  expect(item.id).not.toBe('')
  expect({ ...item, id: '' }).toEqual(doArquivo('Item 1'))
})

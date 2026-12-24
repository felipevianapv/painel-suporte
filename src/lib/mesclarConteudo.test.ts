import { describe, expect, test } from 'vitest'
import {
  type Anotacao,
  type Base,
  type Dados,
  dadosVazios,
  type ItemCola,
  type Referencia,
} from '../db/tipos.ts'
import { type ArquivoLido, ErroArquivo, lerArquivo } from './lerArquivo.ts'
import { completarIds, mesclarConteudo } from './mesclarConteudo.ts'
import { normalizarTitulo } from './texto.ts'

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
    const { dados, porSecao } = mesclarConteudo(dadosVazios(), novo)
    expect(porSecao.cola).toEqual({ novos: 2, iguais: 0, diferentes: [] })
    expect(dados.cola[0].id).toBe('c1')
    expect(dados.cola[1].id).toMatch(/^[0-9a-f-]{36}$/)
  })

  test('importar duas vezes não duplica, com ou sem id', () => {
    const novo = com({ cola: [doArquivo('Item 1', { id: 'c1' }), doArquivo('Item 2')] })
    const primeira = mesclarConteudo(dadosVazios(), novo).dados
    const { dados, porSecao } = mesclarConteudo(primeira, novo)
    expect(porSecao.cola).toEqual({ novos: 0, iguais: 2, diferentes: [] })
    expect(dados).toEqual(primeira)
  })

  test('item que está nos dois fica com a versão daqui, mesmo sem eu ter mexido', () => {
    const atual = com({ cola: [doArquivo('Item 1', { id: 'c1' })] })
    const novo = com({ cola: [doArquivo('Item 1', { id: 'c1', tela: '100' })] })
    const { dados, porSecao } = mesclarConteudo(atual, novo)
    expect(porSecao.cola.diferentes).toEqual(['Item 1'])
    expect(dados).toEqual(atual)
  })

  test('nunca troca o que eu editei nem o que eu criei', () => {
    const editado = doArquivo('Item 1', { id: 'c1', tela: 'minha', editadoEm: HOJE })
    const atual = com({ cola: [editado, meu('Item 2')] })
    const novo = com({ cola: [doArquivo('Item 1', { id: 'c1' }), doArquivo('ítem  2', { tela: '9' })] })
    const { dados, porSecao } = mesclarConteudo(atual, novo)
    expect(porSecao.cola).toEqual({ novos: 0, iguais: 0, diferentes: ['Item 1', 'Item 2'] })
    expect(dados).toEqual(atual)
  })

  test('nunca apaga o que não está no arquivo', () => {
    const atual = com({ cola: [meu('Só meu')], anotacoes: [anotacao('a1', 'x')] })
    const { dados } = mesclarConteudo(atual, com({ cola: [doArquivo('Outro')] }))
    expect(dados.cola.map((i) => i.titulo)).toEqual(['Só meu', 'Outro'])
    expect(dados.anotacoes).toEqual(atual.anotacoes)
  })

  test('reconhece o item mesmo depois de eu mudar o título', () => {
    const renomeado = doArquivo('Título novo', { id: 'x', chaveArquivo: 'item 1', editadoEm: HOJE })
    const { dados } = mesclarConteudo(com({ cola: [renomeado] }), com({ cola: [doArquivo('Item 1')] }))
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
    const primeira = mesclarConteudo(dadosVazios(), novo).dados
    expect(new Set(primeira.cola.map((i) => i.id)).size).toBe(3)
    const segunda = mesclarConteudo(primeira, novo).dados
    expect(segunda.cola.map((i) => i.tela)).toEqual(['1', '2', '3'])
  })
})

describe('backup', () => {
  test('dos dois lados editado, fica o daqui, mesmo que o outro seja mais novo', () => {
    const atual = com({ anotacoes: [anotacao('a1', 'daqui', ONTEM)] })
    const novo = com({ anotacoes: [anotacao('a1', 'de lá', AMANHA), anotacao('a2', 'nova')] })
    const { dados } = mesclarConteudo(atual, novo)
    expect(dados.anotacoes.map((a) => a.texto)).toEqual(['daqui', 'nova'])
  })

  test('anotações diferentes com o mesmo título continuam separadas', () => {
    const { dados } = mesclarConteudo(
      com({ anotacoes: [anotacao('a1', 'um')] }),
      com({ anotacoes: [anotacao('a2', 'dois')] }),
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
    )
    expect(dados.whatsapp).toMatchObject([{ texto: 'a', usos: 7 }])
  })
})

test('completarIds dá id a todos sem mudar o resto', () => {
  const [item] = completarIds(com({ cola: [doArquivo('Item 1')] })).cola
  expect(item.id).not.toBe('')
  expect({ ...item, id: '' }).toEqual(doArquivo('Item 1'))
})

describe('uma parte vazia, ausente ou com formato errado nunca apaga a que existe', () => {
  const cola = [{ id: 'a', titulo: 'Item' }]
  const telas = [{ codigo: '1', nome: 'x' }, { codigo: '2', nome: 'y' }]
  const casos = [{ titulo: 'c', licao: 'l' }]
  const chamada = { regras: ['r1'], exemplos: [{ descricao: 'd', solucao: 's', motivo: 'm' }] }

  const ler = (partes: object): ArquivoLido =>
    lerArquivo(JSON.stringify({ formato: 'painel-suporte-conteudo', versao: 1, ...partes }), HOJE)
  const atual = mesclarConteudo(dadosVazios(), ler({ cola, telas, casos, chamada }).dados).dados
  const depoisDe = (lido: ArquivoLido) => mesclarConteudo(atual, lido.dados).dados

  test.each([
    ['vazia', { cola: [], telas: [], casos: [], chamada: {} }, 'vazia'],
    ['nula', { cola: null, telas: null, casos: null }, 'vazia'],
    ['ausente', {}, 'ausente'],
    ['objeto no lugar de lista', { cola: {}, telas: { a: telas }, casos: { a: casos } }, 'formato'],
    ['textos no lugar de objetos', { cola: ['a'], telas: ['1 - x'], casos: ['c: l'] }, 'formato'],
    ['campos com outro nome', { cola: [{ nome: 'a' }], telas: [{ cod: '1' }], casos: [{ x: 1 }] }, 'formato'],
  ])('%s', (_nome, partes, situacao) => {
    const lido = ler(partes)
    expect(lido.secoes).toMatchObject({ cola: situacao, telas: situacao, casos: situacao })
    expect(lido.problemas).toHaveLength(situacao === 'formato' ? 3 : 0)
    expect(depoisDe(lido)).toEqual(atual)
  })

  test('campo vazio dentro das regras da chamada não apaga o daqui', () => {
    const { dados } = ler({ chamada: { regras: ['r2'], exemplos: [] } })
    const registro = mesclarConteudo(atual, dados).dados.referencia.find((r) => r.id === 'chamada')
    expect(registro?.valor).toMatchObject({ regras: ['r1', 'r2'], exemplos: chamada.exemplos })
  })

  test('lista que ficou zerada aqui volta com um backup, mesmo mais antigo', () => {
    const registro = (valor: typeof casos, atualizadoEm: string) => ({
      id: 'casos' as const,
      valor: valor.map((caso) => ({ ...caso, fiscal: false })),
      criadoEm: ONTEM,
      atualizadoEm,
    })
    const { dados } = mesclarConteudo(
      com({ referencia: [registro([], AMANHA)] }),
      com({ referencia: [registro(casos, ONTEM)] }),
    )
    expect(dados.referencia[0].valor).toHaveLength(1)
  })

  test('só aceita o formato e a versão do painel', () => {
    for (const errado of [{ versao: 2 }, { versao: undefined }, { versao: '1' }, { formato: 'outro' }]) {
      expect(() => ler(errado)).toThrow(ErroArquivo)
    }
  })
})

describe('mesclar junta as listas de consulta', () => {
  const ler = (partes: object): Dados =>
    lerArquivo(JSON.stringify({ formato: 'painel-suporte-conteudo', versao: 1, ...partes }), HOJE).dados
  const juntar = (aqui: object, arquivo: object) => {
    const atual = mesclarConteudo(dadosVazios(), ler(aqui)).dados
    const { dados, porSecao } = mesclarConteudo(atual, ler(arquivo))
    const valor = Object.fromEntries(dados.referencia.map((r) => [r.id, r.valor])) as Partial<Referencia>
    return { valor, porSecao }
  }
  const tela = (codigo: string, nome = `Tela ${codigo}`) => ({ codigo, nome, tipo: '', obs: '' })
  const tres = [tela('1'), tela('2'), tela('3')]

  test('arquivo com 1 tela quando tenho 3: ficam as 3 mais a nova', () => {
    expect(juntar({ telas: tres }, { telas: [tela('2')] }).valor.telas).toEqual(tres)
    const { valor, porSecao } = juntar({ telas: tres }, { telas: [tela('9')] })
    expect(valor.telas).toEqual([...tres, tela('9')])
    expect(porSecao.telas).toEqual({ novos: 1, iguais: 0, diferentes: [] })
  })

  test('mesma chave com texto diferente: fica o daqui e o resumo conta', () => {
    const { valor, porSecao } = juntar(
      {
        telas: tres,
        glossario: [{ termo: 'Emissão', definicao: 'minha' }],
        casos: [{ id: 'k1', titulo: 'Caso A', licao: 'minha' }, { titulo: 'Caso  B', licao: 'minha' }],
      },
      {
        telas: [tela('2', 'Outro nome')],
        glossario: [{ termo: 'emissao', definicao: 'outra' }, { termo: 'Novo', definicao: 'n' }],
        casos: [{ id: 'k1', titulo: 'Mudou', licao: 'x' }, { titulo: 'caso b', licao: 'x' }, { titulo: 'C', licao: 'x' }],
      },
    )
    expect(valor.telas).toEqual(tres)
    expect(valor.glossario?.map((g) => g.definicao)).toEqual(['minha', 'n'])
    expect(valor.casos?.map((c) => c.titulo)).toEqual(['Caso A', 'Caso  B', 'C'])
    expect(porSecao.telas.diferentes).toEqual(['2 Tela 2'])
    expect(porSecao.casos).toEqual({ novos: 1, iguais: 0, diferentes: ['Caso A', 'Caso  B'] })
  })

  test('código repetido no arquivo não vira cópia do que já tenho', () => {
    const { valor } = juntar({ telas: [tela('1', 'a')] }, { telas: [tela('1', 'b'), tela('1', 'a')] })
    expect(valor.telas?.map((t) => t.nome)).toEqual(['a', 'b'])
  })

  test('regras, motivos e plantão também só juntam', () => {
    const plantao = (hora: string, regras: string[]) => ({
      expediente: { seg_sex: [['08:00', hora]], sab: [] },
      plantao: { seg_sex: [], sab: [], dom_feriado: [] },
      regras,
    })
    const { valor, porSecao } = juntar(
      {
        chamada: { regras: ['a'], arvore_motivo: [{ nome: 'R', filhos: ['1', '2'] }] },
        plantao: plantao('12:00', ['p']),
      },
      {
        chamada: { regras: ['b'], arvore_motivo: [{ nome: 'R', filhos: ['2', '3'] }, 'S'] },
        plantao: plantao('18:00', ['q']),
      },
    )
    expect(valor.chamada?.regras).toEqual(['a', 'b'])
    expect(valor.chamada?.arvore_motivo).toEqual([{ nome: 'R', filhos: ['1', '2', '3'] }, 'S'])
    expect(porSecao.chamada).toEqual({ novos: 3, iguais: 2, diferentes: [] })
    expect(valor.plantao?.expediente.seg_sex).toEqual([['08:00', '12:00']])
    expect(valor.plantao?.regras).toEqual(['p', 'q'])
  })
})

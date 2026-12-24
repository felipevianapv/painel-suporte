import { beforeAll, describe, expect, test, vi } from 'vitest'
import { type Base, type Dados, dadosVazios, NOMES_LISTAS, SECOES } from '../db/tipos.ts'
import { contarDados, secoesDiferentes } from '../features/backup/contagem.ts'
import { montarBackup, nomeDaCopia, nomeDoBackup } from './backup.ts'
import { type ArquivoLido, lerArquivo } from './lerArquivo.ts'
import { mesclarConteudo, substituirTudo } from './mesclarConteudo.ts'
import { FORMULARIO_VAZIO } from './montarChamada.ts'

// Exporta milhares de itens falsos, importa em um painel vazio e compara tudo.

const DIA = '2026-01-02T12:00:00.000Z'
const SITE = 'https://exemplo.github.io/painel/'
const varios = <T>(quantos: number, criar: (i: number) => T): T[] =>
  Array.from({ length: quantos }, (_, i) => criar(i))

/** Mistura de tudo: meu, do arquivo, editado, só leitura e com id estranho. */
function base(tipo: string, i: number): Base {
  return {
    id: i % 7 === 0 ? `${tipo}/ç ${i}` : `${tipo}${i}`,
    criadoEm: DIA,
    atualizadoEm: DIA,
    editadoEm: i % 3 === 0 ? DIA : null,
    chaveArquivo: i % 2 === 0 ? `chave ${i % 50}` : null,
    origem: i % 4 === 0 ? 'Eu' : 'Manual',
    somenteLeitura: i % 5 === 0,
  }
}

function painelCheio(): Dados {
  const carimbos = { criadoEm: DIA, atualizadoEm: DIA }
  const grande = varios(300, (i) => `passo ${i} ${'texto '.repeat(50)}`)
  return {
    cola: varios(5000, (i) => ({
      ...base('c', i),
      categoria: `Grupo ${i % 9}`,
      titulo: `Item ${i % 4000}`,
      tela: String(i),
      passos: i % 100 === 0 ? grande : ['um', 'dois "aspas" \\ 😀'],
      cuidados: 'linha 1\nlinha 2',
      fiscal: i % 2 === 0,
      tags: ['a', 'b'],
    })),
    rejeicoes: varios(2000, (i) => ({
      ...base('r', i),
      codigo: String(i % 900),
      mensagem: `m${i}`,
      causa: '',
      orientacao: 'o',
      tipo: 'NF-e',
      fiscal: true,
    })),
    mensagensSistema: varios(2000, (i) => ({ ...base('m', i), mensagem: `m${i}`, onde: '', causa: 'c', acao: '' })),
    whatsapp: varios(1000, (i) => ({
      ...base('w', i),
      titulo: `t${i}`,
      texto: 'oi {nome}',
      fixa: i % 2 === 0,
      textoOriginal: i % 2 === 0 ? 'oi' : null,
      usos: i,
    })),
    links: varios(500, (i) => ({ ...base('l', i), nome: `n${i}`, url: `https://x.y/${i}`, grupo: '', nota: '', ordem: i })),
    anotacoes: varios(3000, (i) => ({ ...base('a', i), titulo: `n${i}`, texto: 'x', tags: [], fixada: i % 9 === 0 })),
    chamadasModelos: varios(300, (i) => ({
      ...base('h', i),
      nome: `modelo ${i}`,
      formulario: { ...FORMULARIO_VAZIO, pedido: `p${i}`, fiscal: true },
    })),
    fotos: varios(20, (i) => ({
      id: `f${i}`,
      ...carimbos,
      donoTipo: 'cola' as const,
      donoId: `c${i + 1}`,
      imagem: new Blob([Uint8Array.from(varios(5000, (j) => (i * 31 + j * 7) % 256))], { type: 'image/jpeg' }),
    })),
    preferencias: {
      // c7 tem id estranho de propósito (veja base).
      favoritos: ['c/ç 7', ...varios(300, (i) => `c${i * 7 + 1}`)],
      grupos: { 'Grupo 1': 'estudar', 'Grupo 2': 'sem', 'Categoria "ç" 😀': 'rotinas', __proto__x: 'atendimento' },
    },
    referencia: [
      // O último não tem código nem nome: do backup, volta mesmo assim.
      { id: 'telas', valor: varios(3000, (i) => ({ codigo: i < 2999 ? String(i) : '', nome: '', tipo: 't', obs: '' })), ...carimbos },
      { id: 'funcoes', valor: varios(2000, (i) => ({ codigo: String(i), nome: 'f', tela: '1', obs: '' })), ...carimbos },
      { id: 'glossario', valor: varios(2000, (i) => ({ termo: `g${i % 1500}`, definicao: `d${i}` })), ...carimbos },
      { id: 'casos', valor: varios(1000, (i) => ({ id: `k${i}`, titulo: `c${i}`, licao: 'l', fiscal: true })), ...carimbos },
      { id: 'pdv_codigos', valor: varios(300, (i) => ({ codigo: String(i), funcao: 'p' })), ...carimbos },
      { id: 'pdv_observacoes', valor: ['o1', 'o2'], ...carimbos },
      { id: 'telas_nao_mexer', valor: 'aviso', ...carimbos },
      {
        id: 'chamada',
        valor: {
          campos_padrao: { status: 's', tipo_chamada: '', tipo_atendimento: 'a', processo: '' },
          regras: ['r1', 'r2'],
          arvore_motivo: [{ nome: 'R', filhos: ['1', { nome: 'S', filhos: ['2'] }] }, '3'],
          atalhos_motivo: [{ situacao: 's', motivo: 'm' }],
          exemplos: [{ descricao: 'd', solucao: 's', motivo: 'm' }],
        },
        ...carimbos,
      },
      {
        id: 'plantao',
        valor: {
          expediente: { seg_sex: [['08:00', '12:00']], sab: [] },
          plantao: { seg_sex: [], sab: [['07:00', '20:00']], dom_feriado: [] },
          observacao_horario_hetosoft: 'o',
          regras: ['r'],
        },
        ...carimbos,
      },
    ],
  }
}

const bytes = async (dados: Dados) =>
  Promise.all(dados.fotos.map(async ({ imagem }) => `${imagem.type} ${new Uint8Array(await imagem.arrayBuffer()).join()}`))

describe('exportar tudo e importar em um painel vazio', () => {
  const original = painelCheio()
  let lido: ArquivoLido

  beforeAll(async () => {
    // O Node não tem o FileReader do navegador. Este faz só o que o app usa.
    vi.stubGlobal(
      'FileReader',
      class {
        result = ''
        onload: () => void = () => undefined
        readAsDataURL(imagem: Blob) {
          void imagem.arrayBuffer().then((conteudo) => {
            const letras = Array.from(new Uint8Array(conteudo), (byte) => String.fromCharCode(byte))
            this.result = `data:${imagem.type};base64,${btoa(letras.join(''))}`
            this.onload()
          })
        }
      },
    )
    const arquivo = await montarBackup(original, new Date(DIA), SITE)
    lido = lerArquivo(await arquivo.text(), '2030-01-01T00:00:00.000Z')
  })

  test('o arquivo diz de onde saiu e quando, e nada ficou de fora', () => {
    expect(lido).toMatchObject({ tipo: 'backup', endereco: SITE, geradoEm: DIA, problemas: [] })
    expect(secoesDiferentes(contarDados(original), contarDados(lido.dados))).toEqual([])
    for (const secao of SECOES) expect(contarDados(original)[secao], secao).toBeGreaterThan(0)
  })

  test.each([
    ['Mesclar', () => mesclarConteudo(dadosVazios(), lido.dados).dados],
    ['Substituir tudo', () => substituirTudo(dadosVazios(), lido.dados)],
  ])('%s: item por item igual ao original', async (_nome, importar) => {
    const painelNovo = importar()
    for (const lista of NOMES_LISTAS) expect(painelNovo[lista]).toEqual(original[lista])
    // O banco devolve estas partes por ordem de nome, então a ordem aqui não conta.
    const porNome = ({ referencia }: Dados) => Object.fromEntries(referencia.map((r) => [r.id, r]))
    expect(porNome(painelNovo)).toEqual(porNome(original))
    const semImagem = ({ fotos }: Dados) => fotos.map((foto) => ({ ...foto, imagem: null }))
    expect(semImagem(painelNovo)).toEqual(semImagem(original))
    expect(await bytes(painelNovo)).toEqual(await bytes(original))
    expect(painelNovo.preferencias).toEqual(original.preferencias)
  })

  test('a conferência percebe um único item faltando', () => {
    for (const lista of NOMES_LISTAS) {
      const faltando = { ...original, [lista]: original[lista].slice(1) }
      expect(secoesDiferentes(contarDados(original), contarDados(faltando))).toEqual([lista])
    }
    const { favoritos = [], grupos = {} } = original.preferencias ?? {}
    const semUm = { ...original, preferencias: { favoritos: favoritos.slice(1), grupos } }
    expect(secoesDiferentes(contarDados(original), contarDados(semUm))).toEqual(['favoritos'])
    const semGrupos = { ...original, preferencias: { favoritos, grupos: {} } }
    expect(secoesDiferentes(contarDados(original), contarDados(semGrupos))).toEqual(['grupos'])
  })
})

test('nome do arquivo tem lugar, dia e hora de Cuiabá', () => {
  const data = new Date('2026-12-24T01:13:05.000Z')
  expect(nomeDoBackup(data, SITE)).toBe('backup-site-2026-12-23-2113.json')
  expect(nomeDoBackup(data, 'http://localhost:5173/')).toBe('backup-localhost-2026-12-23-2113.json')
  expect(nomeDaCopia(data, SITE)).toBe('backup-site-antes-de-importar-2026-12-23-211305.json')
})

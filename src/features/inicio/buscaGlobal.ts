import type { AbaId } from '../../abas.ts'
import type { EstadoBanco } from '../../db/estado.ts'
import { buscaNormalizada } from '../../lib/buscaNormalizada.ts'
import { linkDaAba } from '../../lib/rota.ts'
import { linkDeReferencia, type TabelaReferencia } from '../cola/linkReferencia.ts'

export type Achado = { titulo: string; detalhe: string; endereco: string }
export type GrupoDeAchados = { nome: string; aba: AbaId; achados: Achado[] }

type Fonte = Pick<EstadoBanco, 'listas' | 'referencia'>

/** Procura em todas as abas. Só devolve os grupos em que achou alguma coisa. */
export function buscarEmTudo({ listas, referencia }: Fonte, termo: string): GrupoDeAchados[] {
  const grupos: GrupoDeAchados[] = []

  function procurar<T>(
    nome: string,
    aba: AbaId,
    itens: readonly T[] | undefined,
    textosDe: (item: T) => readonly string[],
    mostrar: (item: T) => { titulo: string; detalhe: string; item: string },
  ) {
    const achados = buscaNormalizada(itens ?? [], termo, textosDe).map((achado) => {
      const { titulo, detalhe, item } = mostrar(achado)
      return { titulo, detalhe, endereco: linkDaAba(aba, item) }
    })
    if (achados.length > 0) grupos.push({ nome, aba, achados })
  }

  /** Linhas da Referência rápida: [código, nome, ...resto]. */
  function procurarTabela(nome: string, tabela: TabelaReferencia, linhas: string[][] = []) {
    procurar(
      nome,
      'cola',
      linhas,
      (linha) => linha,
      ([codigo, texto]) => ({
        titulo: codigo,
        detalhe: texto,
        item: linkDeReferencia(tabela, `${codigo} ${texto}`),
      }),
    )
  }

  procurar(
    'Cola Sol.NET',
    'cola',
    listas.cola,
    (i) => [i.titulo, i.tela, i.categoria, i.cuidados, ...i.passos, ...i.tags],
    (i) => ({ titulo: i.titulo, detalhe: i.tela || i.categoria, item: i.id }),
  )
  procurarTabela(
    'Telas (F1)',
    'telas',
    referencia.telas?.map((t) => [t.codigo, t.nome, t.tipo, t.obs]),
  )
  procurarTabela(
    'Funções',
    'funcoes',
    referencia.funcoes?.map((f) => [f.codigo, f.nome, f.tela, f.obs]),
  )
  procurarTabela(
    'Códigos do PDV',
    'pdv',
    referencia.pdv_codigos?.map((c) => [c.codigo, c.funcao]),
  )
  procurarTabela(
    'Glossário',
    'glossario',
    referencia.glossario?.map((g) => [g.termo, g.definicao]),
  )
  procurar(
    'Rejeições fiscais',
    'rejeicoes',
    listas.rejeicoes,
    (r) => [r.codigo, r.mensagem, r.causa, r.orientacao, r.tipo],
    (r) => ({
      titulo: [r.codigo, r.mensagem].filter(Boolean).join(' - '),
      detalhe: r.causa,
      item: r.id,
    }),
  )
  procurar(
    'Mensagens do sistema',
    'rejeicoes',
    listas.mensagensSistema,
    (m) => [m.mensagem, m.onde, m.causa, m.acao],
    (m) => ({ titulo: m.mensagem, detalhe: m.onde || m.causa, item: m.id }),
  )
  procurar(
    'Casos reais',
    'rejeicoes',
    referencia.casos?.map((caso, posicao) => ({ ...caso, posicao })),
    (c) => [c.titulo, c.licao],
    (c) => ({ titulo: c.titulo, detalhe: c.licao, item: `caso:${c.posicao}` }),
  )
  procurar(
    'Mensagens WhatsApp',
    'whatsapp',
    listas.whatsapp,
    (m) => [m.titulo, m.texto],
    (m) => ({ titulo: m.titulo, detalhe: m.texto, item: m.id }),
  )
  procurar(
    'Anotações',
    'anotacoes',
    listas.anotacoes,
    (a) => [a.titulo, a.texto, ...a.tags],
    (a) => ({ titulo: a.titulo, detalhe: a.texto, item: a.id }),
  )
  procurar(
    'Links',
    'links',
    listas.links,
    (l) => [l.nome, l.url, l.grupo, l.nota],
    (l) => ({ titulo: l.nome, detalhe: l.nota || l.url, item: l.id }),
  )

  return grupos
}

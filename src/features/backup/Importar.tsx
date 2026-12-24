import { useRef, useState } from 'react'
import { explicarErro, guardarMeta, importar, lerTudo } from '../../db/db.ts'
import { recarregar, useEstadoBanco } from '../../db/estado.ts'
import { preferenciasFalharam, usePreferencias } from '../../db/preferencias.ts'
import { descreverEndereco, enderecoAtual } from '../../lib/endereco.ts'
import { dataHora, plural } from '../../lib/formato.ts'
import { devolverFoco } from '../../lib/foco.ts'
import { type ArquivoLido, ErroArquivo, lerArquivo } from '../../lib/lerArquivo.ts'
import type { ResumoMescla } from '../../lib/parear.ts'
import { baixarCopia, montarCopia } from './copiaAutomatica.ts'
import { contarDados, type Contagens, contarTela, secoesDiferentes } from './contagem.ts'
import { pedirProtecao } from './protecao.ts'
import { type LinhaPrevia, preverImportacao } from './preverImportacao.ts'
import { Previa } from './Previa.tsx'

type Modo = 'mesclar' | 'substituir'

type Conferencia = {
  arquivo: string
  lido: ArquivoLido
  /** O que cada opção faria com o que existe agora. */
  previas: Record<Modo, LinhaPrevia[]>
  /** O que havia aqui quando o resumo foi feito. */
  aqui: Contagens
  /** Veio da cópia automática: só faz sentido substituir. */
  voltando: boolean
}

type Fase =
  | { nome: 'inicio' }
  | ({ nome: 'conferindo' | 'confirmando' | 'gravando' } & Conferencia)
  | { nome: 'pronto'; texto: string }
  | { nome: 'erro'; texto: string }

export function Importar() {
  const banco = useEstadoBanco()
  const preferencias = usePreferencias()
  const [fase, setFase] = useState<Fase>({ nome: 'inicio' })
  const campoRef = useRef<HTMLInputElement>(null)

  /** Lê o arquivo e mostra o que vai mudar. Aqui ainda não grava nada. */
  async function conferir(arquivo: string, conteudo: Blob, voltando: boolean) {
    try {
      const lido = lerArquivo(await conteudo.text(), new Date().toISOString())
      const atual = await lerTudo()
      const previas = {
        mesclar: preverImportacao(atual, lido, 'mesclar'),
        substituir: preverImportacao(atual, lido, 'substituir'),
      }
      const nome = voltando ? 'confirmando' : 'conferindo'
      setFase({ nome, arquivo, lido, previas, aqui: contarDados(atual), voltando })
      devolverFoco(['importar-resumo'])
    } catch (erro) {
      const texto = erro instanceof ErroArquivo ? erro.message : 'Não consegui ler este arquivo.'
      setFase({ nome: 'erro', texto })
    }
  }

  async function gravar(dados: Conferencia, modo: Modo) {
    const { arquivo, lido } = dados
    setFase({ ...dados, nome: 'gravando' })
    try {
      // Primeiro o backup do que existe. Se ele falhar, a importação nem começa.
      const copia = await montarCopia()
      if (copia) baixarCopia(copia)
      const resumos = await importar(lido.dados, modo, copia?.arquivo ?? null)
      await guardarMeta('ultimaImportacao', { arquivo, geradoEm: lido.geradoEm })
      await recarregar()
      const aviso = copia ? ` Antes, guardei uma cópia aqui e nos downloads: ${copia.nome}.` : ''
      const falhou = preferenciasFalharam()
        ? ' O navegador não deixou guardar os favoritos e os grupos.'
        : ''
      setFase({ nome: 'pronto', texto: contarResultado(resumos, modo) + aviso + falhou })
      void pedirProtecao()
    } catch (erro) {
      setFase({ nome: 'erro', texto: `Nada foi mudado. ${explicarErro(erro)}` })
    }
    devolverFoco(['importar-escolher'])
  }

  function cancelar() {
    setFase({ nome: 'inicio' })
    devolverFoco(['importar-escolher'])
  }

  const { copiaAntes } = banco
  const mudou =
    (fase.nome === 'conferindo' || fase.nome === 'confirmando') &&
    secoesDiferentes(fase.aqui, contarTela(banco, preferencias)).length > 0
  const parado = fase.nome === 'inicio' || fase.nome === 'pronto' || fase.nome === 'erro'

  return (
    <section className="cartao" aria-labelledby="importar-titulo">
      <h2 id="importar-titulo">Importar</h2>
      <p>
        Escolha o <strong>conteudo-privado.json</strong> ou um backup exportado aqui. O arquivo é
        lido só neste navegador e nada é enviado para a internet.
      </p>

      <input
        ref={campoRef}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Arquivo para importar"
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          if (arquivo) void conferir(arquivo.name, arquivo, false)
          e.target.value = '' // permite escolher o mesmo arquivo de novo
        }}
      />
      {parado && (
        <button
          id="importar-escolher"
          type="button"
          className="botao botao--principal botao--curto"
          disabled={banco.situacao !== 'pronto'}
          onClick={() => campoRef.current?.click()}
        >
          Escolher arquivo
        </button>
      )}

      <div role="status">
        {fase.nome === 'erro' && <p className="aviso aviso--erro">{fase.texto}</p>}
        {fase.nome === 'pronto' && !banco.vazio && <p className="aviso aviso--sucesso">{fase.texto}</p>}
        {fase.nome === 'gravando' && <p>Gravando...</p>}
      </div>

      {(fase.nome === 'conferindo' || fase.nome === 'confirmando') && (
        <div id="importar-resumo" className="saida" tabIndex={-1}>
          <Resumo {...fase} modo={fase.nome === 'conferindo' ? 'mesclar' : 'substituir'} />
          {mudou && (
            <>
              <p className="aviso aviso--erro" role="alert">
                Os dados mudaram em outra aba do painel, e este resumo ficou velho. Feche e escolha o
                arquivo de novo.
              </p>
              <button type="button" className="botao botao--curto" onClick={cancelar}>
                Fechar
              </button>
            </>
          )}

          {!mudou && fase.nome === 'conferindo' && temOQueImportar(fase.lido) && (
            <>
              <p className="apagado">
                <strong>Mesclar</strong> só junta: mantém tudo que você tem e acrescenta o que é novo.
                Quando o mesmo item está nos dois, fica o seu. <strong>Substituir tudo</strong> apaga
                o que está aqui e deixa só o arquivo; antes, mostro o que será apagado. Nos dois
                casos, guardo antes uma cópia do que existe agora.
              </p>
              <div className="linha">
                <button
                  type="button"
                  className="botao botao--principal"
                  onClick={() => void gravar(fase, 'mesclar')}
                >
                  Mesclar
                </button>
                <button
                  type="button"
                  className="botao"
                  onClick={() => {
                    if (banco.vazio) return void gravar(fase, 'substituir')
                    setFase({ ...fase, nome: 'confirmando' })
                    devolverFoco(['importar-resumo'])
                  }}
                >
                  Substituir tudo
                </button>
                <button type="button" className="botao" onClick={cancelar}>
                  Cancelar
                </button>
              </div>
            </>
          )}
          {!mudou && fase.nome === 'conferindo' && !temOQueImportar(fase.lido) && (
            <button type="button" className="botao botao--curto" onClick={cancelar}>
              Fechar
            </button>
          )}

          {!mudou && fase.nome === 'confirmando' && (
            <>
              <p className="aviso aviso--erro">
                {fase.voltando
                  ? 'Isto troca tudo que está guardado agora pela cópia. O que você mudou depois dela sai daqui. '
                  : 'Isto apaga tudo que está guardado agora e deixa só o arquivo. '}
                {banco.meus > 0 &&
                  `Você tem ${plural(banco.meus, 'item criado ou editado', 'itens criados ou editados')} por você. `}
                Antes, guardo uma cópia de como está agora.
              </p>
              <div className="linha">
                <button
                  type="button"
                  className="botao botao--perigo"
                  onClick={() => void gravar(fase, 'substituir')}
                >
                  {fase.voltando ? 'Voltar como estava' : 'Apagar e substituir'}
                </button>
                <button
                  type="button"
                  className="botao"
                  onClick={() => {
                    if (fase.voltando) return cancelar()
                    setFase({ ...fase, nome: 'conferindo' })
                    devolverFoco(['importar-resumo'])
                  }}
                >
                  {fase.voltando ? 'Cancelar' : 'Voltar'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {parado && copiaAntes && (
        <div className="saida">
          <h3>Voltar atrás</h3>
          <p>
            Tenho uma cópia de como estava antes da importação de {dataHora(copiaAntes.em)}. Você vê
            o que muda antes de confirmar.
          </p>
          <button
            type="button"
            className="botao botao--curto"
            onClick={() => void conferir('Cópia automática', copiaAntes.arquivo, true)}
          >
            Conferir a cópia
          </button>
        </div>
      )}

      {banco.ultimaImportacao && (
        <p className="apagado">
          Última importação: {banco.ultimaImportacao.arquivo}, em{' '}
          {dataHora(banco.ultimaImportacao.em)}.
        </p>
      )}
    </section>
  )
}

function temOQueImportar({ secoes }: ArquivoLido): boolean {
  return Object.values(secoes).includes('ok')
}

function Resumo({ arquivo, lido, previas, modo }: Conferencia & { modo: Modo }) {
  const { problemas, tipo, geradoEm, endereco } = lido

  return (
    <>
      <h3>{arquivo}</h3>
      {tipo === 'backup' ? (
        <p>
          Backup feito em <strong>{geradoEm ? dataHora(geradoEm) : 'data desconhecida'}</strong>,{' '}
          {endereco ? (
            <>
              no endereço <strong>{descreverEndereco(endereco)}</strong>
            </>
          ) : (
            'mas o arquivo não diz em qual endereço (é de uma versão antiga do painel)'
          )}
          . Você está em <strong>{descreverEndereco(enderecoAtual())}</strong>.
        </p>
      ) : (
        <p>Conteúdo inicial{geradoEm && `, gerado em ${dataHora(geradoEm)}`}.</p>
      )}
      <p>
        Nada foi gravado ainda. Se você {modo === 'mesclar' ? 'mesclar' : 'continuar'}, acontece
        isto:
      </p>
      <Previa linhas={previas[modo]} />
      {!temOQueImportar(lido) && <p className="aviso">Nada que dê para importar.</p>}
      {problemas.map((problema) => (
        <p key={problema} className="aviso">
          {problema}
        </p>
      ))}
    </>
  )
}

function contarResultado(resumos: ResumoMescla[], modo: Modo): string {
  if (modo === 'substituir') return 'Pronto. Agora o painel tem só o que veio do arquivo.'
  const novos = resumos.reduce((soma, resumo) => soma + resumo.novos, 0)
  const existiam = resumos.reduce((soma, { iguais, diferentes }) => soma + iguais + diferentes.length, 0)
  return `Pronto. ${plural(novos, 'item novo', 'itens novos')} e ${plural(existiam, 'que já existia e ficou como estava', 'que já existiam e ficaram como estavam')}. Nada foi apagado.`
}

import { useState } from 'react'
import { explicarErro, guardarMeta, lerTudo } from '../../db/db.ts'
import { recarregar, useEstadoBanco } from '../../db/estado.ts'
import { usePreferencias } from '../../db/preferencias.ts'
import { type Dados, SECOES } from '../../db/tipos.ts'
import { baixar, montarBackup, nomeDoBackup } from '../../lib/backup.ts'
import { descreverEndereco, enderecoAtual } from '../../lib/endereco.ts'
import { devolverFoco } from '../../lib/foco.ts'
import { dataHora } from '../../lib/formato.ts'
import { ErroArquivo, lerArquivo } from '../../lib/lerArquivo.ts'
import { useAgora } from '../../lib/relogio.ts'
import { contarDados, type Contagens, contarTela, NOMES, secoesDiferentes } from './contagem.ts'

const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000

/** O que vai para o arquivo, do jeito que estava ao clicar em "Exportar tudo". */
type Retrato = { dados: Dados; noPainel: Contagens }

type Conferido = {
  arquivo: Blob
  nomeDoArquivo: string
  noPainel: Contagens
  noArquivo: Contagens
  /** O que não deu para reler, em português simples. */
  problemas: string[]
}

type Fase =
  | { nome: 'inicio' }
  | ({ nome: 'resumo' | 'gerando' } & Retrato)
  | ({ nome: 'pronto' | 'naoBateu' } & Conferido)
  | { nome: 'erro'; texto: string }

export function Exportar() {
  const banco = useEstadoBanco()
  const preferencias = usePreferencias()
  const { ultimoBackup, vazio, situacao } = banco
  const [fase, setFase] = useState<Fase>({ nome: 'inicio' })
  const agora = useAgora()
  const atrasado =
    ultimoBackup !== null && agora.getTime() - Date.parse(ultimoBackup) > SETE_DIAS_MS

  /** Lê o banco e mostra o resumo. Ainda não cria nenhum arquivo. */
  async function conferir() {
    try {
      await recarregar()
      const dados = await lerTudo()
      setFase({ nome: 'resumo', dados, noPainel: contarDados(dados) })
      devolverFoco(['exportar-resumo'])
    } catch (erro) {
      setFase({ nome: 'erro', texto: `Não consegui ler o painel. ${explicarErro(erro)}` })
    }
  }

  /** Gera o arquivo, lê de volta e só baixa se tudo bater. */
  async function gerar({ dados, noPainel }: Retrato) {
    setFase({ nome: 'gerando', dados, noPainel })
    try {
      const data = new Date()
      const endereco = enderecoAtual()
      const nomeDoArquivo = nomeDoBackup(data, endereco)
      const arquivo = await montarBackup(dados, data, endereco)
      const relido = lerArquivo(await arquivo.text(), data.toISOString())
      const noArquivo = contarDados(relido.dados)
      const { problemas } = relido
      const conferido = { arquivo, nomeDoArquivo, noPainel, noArquivo, problemas }

      if (secoesDiferentes(noPainel, noArquivo).length > 0 || problemas.length > 0) {
        setFase({ nome: 'naoBateu', ...conferido })
      } else {
        baixar(arquivo, nomeDoArquivo)
        await guardarMeta('ultimoBackup', true)
        await recarregar()
        setFase({ nome: 'pronto', ...conferido })
      }
      devolverFoco(['exportar-resumo'])
    } catch (erro) {
      const motivo = erro instanceof ErroArquivo ? erro.message : explicarErro(erro)
      setFase({ nome: 'erro', texto: `O backup não foi feito. ${motivo}` })
    }
  }

  function fechar() {
    setFase({ nome: 'inicio' })
    devolverFoco(['exportar-tudo'])
  }

  // Compara o resumo com a tela o tempo todo: outra aba pode mudar os dados.
  const mudaram = fase.nome === 'resumo' ? secoesDiferentes(fase.noPainel, contarTela(banco, preferencias)) : []

  return (
    <section className="cartao" aria-labelledby="exportar-titulo">
      <h2 id="exportar-titulo">Exportar backup</h2>
      <p>
        Os dados ficam só neste navegador e neste endereço:{' '}
        <strong>{descreverEndereco(enderecoAtual())}</strong>. Exporte um backup de vez em quando.
        Trocar de navegador, trocar de computador ou limpar os dados do site apaga tudo, a menos que
        exista um backup.
      </p>
      {situacao === 'pronto' && !vazio && ultimoBackup === null && (
        <p className="aviso">Você ainda não exportou nenhum backup neste navegador.</p>
      )}
      {!vazio && atrasado && <p className="aviso">Faz mais de 7 dias que você não exporta um backup.</p>}

      {(fase.nome === 'inicio' || fase.nome === 'erro') && (
        <button
          id="exportar-tudo"
          type="button"
          className="botao botao--principal botao--curto"
          disabled={vazio || situacao !== 'pronto'}
          onClick={() => void conferir()}
        >
          Exportar tudo
        </button>
      )}
      <div role="status">
        {fase.nome === 'gerando' && <p>Gerando e conferindo o arquivo...</p>}
        {fase.nome === 'erro' && <p className="aviso aviso--erro">{fase.texto}</p>}
      </div>

      {fase.nome === 'resumo' && (
        <div id="exportar-resumo" className="saida" tabIndex={-1}>
          <h3>O que está no painel e vai para o arquivo</h3>
          <ListaContagens noPainel={fase.noPainel} />
          {mudaram.length > 0 && (
            <p className="aviso aviso--erro" role="alert">
              A tela e o resumo não batem em: {mudaram.map((secao) => NOMES[secao]).join(', ')}. Os
              dados mudaram em outra aba do painel. Confira de novo antes de exportar.
            </p>
          )}
          <div className="linha">
            {mudaram.length > 0 ? (
              <button type="button" className="botao botao--principal" onClick={() => void conferir()}>
                Conferir de novo
              </button>
            ) : (
              <button type="button" className="botao botao--principal" onClick={() => void gerar(fase)}>
                Gerar arquivo
              </button>
            )}
            <button type="button" className="botao" onClick={fechar}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {fase.nome === 'pronto' && (
        <div id="exportar-resumo" className="saida" tabIndex={-1}>
          <p className="aviso aviso--sucesso">
            Conferido: reli o arquivo e todas as seções batem com o painel.
          </p>
          <ListaContagens noPainel={fase.noPainel} noArquivo={fase.noArquivo} />
          <p>
            Entreguei <strong>{fase.nomeDoArquivo}</strong> ao navegador. Veja se ele está nos downloads: essa
            última parte o painel não consegue conferir.
          </p>
          <button type="button" className="botao botao--curto" onClick={fechar}>
            Fechar
          </button>
        </div>
      )}

      {fase.nome === 'naoBateu' && (
        <div id="exportar-resumo" className="saida saida--erro" tabIndex={-1}>
          <p className="aviso aviso--erro" role="alert">
            O arquivo não bate com o painel. Nada foi baixado, e este backup não está completo.
          </p>
          <ListaContagens noPainel={fase.noPainel} noArquivo={fase.noArquivo} />
          {fase.problemas.map((problema) => (
            <p key={problema} className="aviso">
              {problema}
            </p>
          ))}
          <div className="linha">
            <button type="button" className="botao botao--principal" onClick={() => void conferir()}>
              Conferir de novo
            </button>
            <button
              type="button"
              className="botao botao--perigo"
              onClick={() => baixar(fase.arquivo, fase.nomeDoArquivo)}
            >
              Baixar mesmo incompleto
            </button>
            <button type="button" className="botao" onClick={fechar}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <p className="apagado">
        Último backup: {ultimoBackup ? dataHora(ultimoBackup) : 'nenhum'}. O arquivo tem conteúdo da
        empresa: guarde em lugar seguro e não suba para o GitHub.
      </p>
    </section>
  )
}

/** Uma contagem por seção. Com `noArquivo`, mostra as duas lado a lado. */
function ListaContagens({ noPainel, noArquivo }: { noPainel: Contagens; noArquivo?: Contagens }) {
  return (
    <ul className="contagens">
      {SECOES.map((secao) => {
        const bate = !noArquivo || noArquivo[secao] === noPainel[secao]
        return (
          <li key={secao} className={bate ? undefined : 'contagens__erro'}>
            {NOMES[secao]}: <strong>{noPainel[secao]}</strong>
            {noArquivo &&
              (bate
                ? ' no painel e no arquivo'
                : ` no painel, mas ${noArquivo[secao]} no arquivo`)}
          </li>
        )
      })}
    </ul>
  )
}

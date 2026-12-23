import { useRef, useState } from 'react'
import { explicarErro, guardarMeta, importar } from '../../db/db.ts'
import { recarregar, useEstadoBanco } from '../../db/estado.ts'
import { type NomeLista, NOMES_LISTAS } from '../../db/tipos.ts'
import { dataHora, plural } from '../../lib/formato.ts'
import { devolverFoco } from '../../lib/foco.ts'
import { type ArquivoLido, ErroArquivo, lerArquivo } from '../../lib/lerArquivo.ts'
import type { ResumoMescla } from '../../lib/mesclarConteudo.ts'
import { BotaoExportar } from './Exportar.tsx'
import { pedirProtecao } from './protecao.ts'
import { descreverContagens, descreverReferencia } from './textos.ts'

type Fase =
  | { nome: 'inicio' }
  | { nome: 'conferindo' | 'confirmando' | 'gravando'; arquivo: string; lido: ArquivoLido }
  | { nome: 'pronto'; texto: string }
  | { nome: 'erro'; texto: string }

export function Importar() {
  const banco = useEstadoBanco()
  const [fase, setFase] = useState<Fase>({ nome: 'inicio' })
  const campoRef = useRef<HTMLInputElement>(null)

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return
    try {
      const lido = lerArquivo(await arquivo.text(), new Date().toISOString())
      setFase({ nome: 'conferindo', arquivo: arquivo.name, lido })
      devolverFoco(['importar-resumo'])
    } catch (erro) {
      const texto = erro instanceof ErroArquivo ? erro.message : 'Não consegui ler este arquivo.'
      setFase({ nome: 'erro', texto })
    }
  }

  async function gravar(arquivo: string, lido: ArquivoLido, modo: 'mesclar' | 'substituir') {
    setFase({ nome: 'gravando', arquivo, lido })
    try {
      const resumo = await importar(lido.dados, lido.tipo, modo)
      await guardarMeta('ultimaImportacao', { arquivo, geradoEm: lido.geradoEm })
      await recarregar()
      setFase({ nome: 'pronto', texto: contarResultado(resumo, modo) })
      void pedirProtecao()
    } catch (erro) {
      setFase({ nome: 'erro', texto: `Nada foi mudado. ${explicarErro(erro)}` })
    }
    devolverFoco(['importar-escolher'])
  }

  const parado = fase.nome === 'inicio' || fase.nome === 'pronto' || fase.nome === 'erro'

  return (
    <section className="cartao cartao--roxo" aria-labelledby="importar-titulo">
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
          void escolher(e.target.files?.[0])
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
          <Resumo arquivo={fase.arquivo} lido={fase.lido} />

          {fase.nome === 'conferindo' && (
            <>
              <p className="apagado">
                <strong>Mesclar</strong> junta com o que já existe e nunca apaga nem troca o que você
                criou ou editou{fase.lido.tipo === 'backup' && ', a não ser por uma edição sua mais recente'}
                . <strong>Substituir tudo</strong> apaga o que está aqui e deixa só o arquivo.
              </p>
              <div className="linha">
                <button
                  type="button"
                  className="botao botao--principal"
                  onClick={() => void gravar(fase.arquivo, fase.lido, 'mesclar')}
                >
                  Mesclar
                </button>
                <button
                  type="button"
                  className="botao"
                  onClick={() => {
                    if (banco.vazio) return void gravar(fase.arquivo, fase.lido, 'substituir')
                    setFase({ ...fase, nome: 'confirmando' })
                    devolverFoco(['importar-resumo'])
                  }}
                >
                  Substituir tudo
                </button>
                <button type="button" className="botao" onClick={() => {
                    setFase({ nome: 'inicio' })
                    devolverFoco(['importar-escolher'])
                  }}
                >
                  Cancelar
                </button>
              </div>
            </>
          )}

          {fase.nome === 'confirmando' && (
            <>
              <p className="aviso aviso--erro">
                Isto apaga tudo que está guardado agora:{' '}
                {[...descreverContagens(banco.contagens, banco.fotos), 'as listas de consulta'].join(', ')}.{' '}
                {banco.meus > 0 &&
                  `Desses, ${plural(banco.meus, 'item foi criado ou editado', 'itens foram criados ou editados')} por você. `}
                Não dá para desfazer.
              </p>
              <BotaoExportar />
              <div className="linha">
                <button
                  type="button"
                  className="botao botao--perigo"
                  onClick={() => void gravar(fase.arquivo, fase.lido, 'substituir')}
                >
                  Apagar e substituir
                </button>
                <button
                  type="button"
                  className="botao"
                  onClick={() => {
                    setFase({ ...fase, nome: 'conferindo' })
                    devolverFoco(['importar-resumo'])
                  }}
                >
                  Voltar
                </button>
              </div>
            </>
          )}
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

function Resumo({ arquivo, lido }: { arquivo: string; lido: ArquivoLido }) {
  const { dados, problemas, tipo, geradoEm } = lido
  const contagens = Object.fromEntries(
    NOMES_LISTAS.map((lista) => [lista, dados[lista].length]),
  ) as Record<NomeLista, number>
  const partes = [
    ...descreverContagens(contagens, dados.fotos.length),
    ...descreverReferencia(dados.referencia),
  ]

  return (
    <>
      <h3>{arquivo}</h3>
      <p>
        {tipo === 'backup' ? 'Backup do painel' : 'Conteúdo inicial'}
        {geradoEm && `, gerado em ${dataHora(geradoEm)}`}. O arquivo tem:
      </p>
      {partes.length > 0 ? (
        <ul className="lista">
          {partes.map((parte) => (
            <li key={parte}>{parte}</li>
          ))}
        </ul>
      ) : (
        <p className="aviso">Nada que dê para importar.</p>
      )}
      {problemas.map((problema) => (
        <p key={problema} className="aviso">
          {problema}
        </p>
      ))}
    </>
  )
}

function contarResultado(resumo: ResumoMescla, modo: 'mesclar' | 'substituir'): string {
  if (modo === 'substituir') return `Pronto. Agora há ${plural(resumo.novos, 'item', 'itens')} do arquivo.`
  const partes = [
    resumo.novos > 0 && plural(resumo.novos, 'item novo', 'itens novos'),
    resumo.atualizados > 0 && plural(resumo.atualizados, 'atualizado', 'atualizados'),
    resumo.iguais > 0 && plural(resumo.iguais, 'já estava igual', 'já estavam iguais'),
    resumo.mantidos > 0 &&
      plural(resumo.mantidos, 'ficou com a versão daqui', 'ficaram com a versão daqui'),
  ].filter(Boolean)
  return `Pronto. ${partes.join(', ') || 'Nenhum item para juntar'}.`
}

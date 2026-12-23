import { useState } from 'react'
import { explicarErro, guardarMeta, lerTudo } from '../../db/db.ts'
import { recarregar, useEstadoBanco } from '../../db/estado.ts'
import { baixar, montarBackup, nomeDoBackup } from '../../lib/backup.ts'
import { dataHora } from '../../lib/formato.ts'
import { useAgora } from '../../lib/relogio.ts'

const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000

export function BotaoExportar({ principal = false }: { principal?: boolean }) {
  const { vazio, situacao } = useEstadoBanco()
  const [ocupado, setOcupado] = useState(false)
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null)

  async function exportar() {
    setOcupado(true)
    setResultado(null)
    try {
      const agora = new Date()
      const nome = nomeDoBackup(agora)
      baixar(await montarBackup(await lerTudo(), agora), nome)
      await guardarMeta('ultimoBackup', true)
      await recarregar()
      setResultado({ ok: true, texto: `Enviei ${nome} para os downloads. Confira se ele está lá.` })
    } catch (erro) {
      setResultado({ ok: false, texto: `Não consegui exportar. ${explicarErro(erro)}` })
    }
    setOcupado(false)
  }

  return (
    <>
      <button
        type="button"
        className={principal ? 'botao botao--principal botao--curto' : 'botao botao--curto'}
        disabled={ocupado || vazio || situacao !== 'pronto'}
        onClick={() => void exportar()}
      >
        {ocupado ? 'Exportando...' : 'Exportar tudo'}
      </button>
      <div role="status">
        {resultado && !vazio && (
          <p className={resultado.ok ? 'aviso aviso--sucesso' : 'aviso aviso--erro'}>
            {resultado.texto}
          </p>
        )}
      </div>
    </>
  )
}

export function Exportar() {
  const { ultimoBackup, vazio, situacao } = useEstadoBanco()
  const agora = useAgora()
  const atrasado =
    ultimoBackup !== null && agora.getTime() - Date.parse(ultimoBackup) > SETE_DIAS_MS

  return (
    <section className="cartao" aria-labelledby="exportar-titulo">
      <h2 id="exportar-titulo">Exportar backup</h2>
      <p>
        Os dados ficam só neste navegador. Exporte um backup de vez em quando. Trocar de navegador,
        trocar de computador ou limpar os dados do site apaga tudo, a menos que exista um backup.
      </p>
      {situacao === 'pronto' && !vazio && ultimoBackup === null && (
        <p className="aviso">Você ainda não exportou nenhum backup neste navegador.</p>
      )}
      {!vazio && atrasado && <p className="aviso">Faz mais de 7 dias que você não exporta um backup.</p>}
      <BotaoExportar principal />
      <p className="apagado">
        Último backup: {ultimoBackup ? dataHora(ultimoBackup) : 'nenhum'}. O arquivo tem conteúdo da
        empresa: guarde em lugar seguro e não suba para o GitHub.
      </p>
    </section>
  )
}

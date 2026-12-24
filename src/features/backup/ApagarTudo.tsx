import { useState } from 'react'
import { apagarTudo, explicarErro } from '../../db/db.ts'
import { recarregar, useEstadoBanco } from '../../db/estado.ts'
import { devolverFoco } from '../../lib/foco.ts'

const PALAVRA = 'APAGAR'

export function ApagarTudo() {
  const { vazio, situacao, copiaAntes } = useEstadoBanco()
  const [aberto, setAberto] = useState(false)
  const [digitado, setDigitado] = useState('')
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null)

  function fechar() {
    setAberto(false)
    setDigitado('')
    devolverFoco(['apagar-tudo'])
  }

  async function apagar() {
    try {
      await apagarTudo()
      await recarregar()
      setResultado({ ok: true, texto: 'Tudo foi apagado deste navegador.' })
    } catch (erro) {
      setResultado({ ok: false, texto: `Nada foi apagado. ${explicarErro(erro)}` })
    }
    fechar()
  }

  return (
    <section className="cartao" aria-labelledby="apagar-titulo">
      <h2 id="apagar-titulo">Apagar tudo</h2>
      <p>
        Apaga deste navegador todo o conteúdo, as anotações, as fotos e a cópia automática. Não dá
        para desfazer.
      </p>

      {!aberto && (
        <button
          id="apagar-tudo"
          type="button"
          className="botao botao--perigo botao--curto"
          disabled={(vazio && !copiaAntes) || situacao !== 'pronto'}
          onClick={() => {
            setResultado(null)
            setAberto(true)
          }}
        >
          Apagar tudo
        </button>
      )}
      <div role="status">
        {resultado && (
          <p className={resultado.ok ? 'aviso aviso--sucesso' : 'aviso aviso--erro'}>
            {resultado.texto}
          </p>
        )}
      </div>

      {aberto && (
        <form
          className="campo"
          onSubmit={(e) => {
            e.preventDefault()
            if (digitado === PALAVRA) void apagar()
          }}
        >
          <label htmlFor="confirmar-apagar">Para confirmar, digite {PALAVRA}</label>
          <input
            id="confirmar-apagar"
            autoFocus
            autoComplete="off"
            value={digitado}
            onChange={(e) => setDigitado(e.target.value)}
          />
          <div className="linha">
            <button type="submit" className="botao botao--perigo" disabled={digitado !== PALAVRA}>
              Apagar de vez
            </button>
            <button type="button" className="botao" onClick={fechar}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

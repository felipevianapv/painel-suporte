import { useEffect, useState } from 'react'
import { useEstadoBanco } from '../../db/estado.ts'
import { estimarEspaco, pedirProtecao, useProtecao, verificarProtecao } from './protecao.ts'
import { descreverContagens, tamanho } from './textos.ts'

export function Espaco() {
  const banco = useEstadoBanco()
  const protecao = useProtecao()
  const [espaco, setEspaco] = useState<{ usado: number; total: number } | null>(null)
  const [pediu, setPediu] = useState(false)

  useEffect(() => {
    void verificarProtecao()
  }, [])

  // Mede de novo sempre que o conteúdo do banco muda.
  useEffect(() => {
    let valendo = true
    void estimarEspaco().then((medida) => valendo && setEspaco(medida))
    return () => {
      valendo = false
    }
  }, [banco])

  const guardado = descreverContagens(banco.contagens, banco.fotos)

  return (
    <section className="cartao cartao--petroleo" aria-labelledby="espaco-titulo">
      <h2 id="espaco-titulo">O que está guardado</h2>
      <p>{guardado.length > 0 ? `${guardado.join(', ')}.` : 'Nada ainda.'}</p>
      <p>
        {espaco
          ? `Espaço usado: ${tamanho(espaco.usado)} de ${tamanho(espaco.total)} que o navegador permite (valor aproximado).`
          : 'Este navegador não informa o espaço usado.'}
      </p>

      <h3>Proteção contra limpeza automática</h3>
      <p>
        Quando o disco enche, o navegador pode apagar dados de sites sozinho. Com a proteção, ele
        não faz isso com o painel. Ela não impede você de limpar os dados do site e não substitui o
        backup.
      </p>
      <div role="status">
        {protecao === 'protegido' && <p className="aviso aviso--sucesso">Proteção ligada.</p>}
        {protecao === 'sem-protecao' && (
          <p className="aviso">
            {pediu
              ? 'O navegador não aceitou agora. Ele costuma aceitar em sites usados com frequência ou salvos nos favoritos.'
              : 'Proteção desligada.'}
          </p>
        )}
        {protecao === 'indisponivel' && (
          <p className="aviso">Este navegador não oferece essa proteção.</p>
        )}
      </div>
      {protecao === 'sem-protecao' && (
        <button
          type="button"
          className="botao botao--curto"
          onClick={() => void pedirProtecao().then(() => setPediu(true))}
        >
          Pedir proteção
        </button>
      )}
    </section>
  )
}

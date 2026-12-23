import { useState } from 'react'
import { CampoBusca } from '../../components/Campos.tsx'
import { useEstadoBanco } from '../../db/estado.ts'
import { plural } from '../../lib/formato.ts'
import { buscarEmTudo, type GrupoDeAchados } from './buscaGlobal.ts'

const MINIMO_DE_LETRAS = 2
const PRIMEIROS = 6

type Props = { termo: string; aoMudar: (termo: string) => void }

export function BuscaGlobal({ termo, aoMudar }: Props) {
  const banco = useEstadoBanco()
  const buscando = termo.trim().length >= MINIMO_DE_LETRAS
  const grupos = buscando ? buscarEmTudo(banco, termo) : []
  const total = grupos.reduce((soma, grupo) => soma + grupo.achados.length, 0)

  return (
    <section className="cartao" aria-label="Busca global">
      <CampoBusca rotulo="Buscar em todas as abas" valor={termo} aoMudar={aoMudar} />
      <p className="apagado" role="status">
        {!buscando && 'Digite pelo menos 2 letras. Não precisa de acento.'}
        {buscando && total === 0 && 'Nada encontrado. Tente outra palavra.'}
        {buscando && total > 0 && plural(total, 'resultado', 'resultados')}
      </p>
      {grupos.map((grupo) => (
        // A "key" com o termo faz o grupo voltar a mostrar só os primeiros.
        <Grupo key={`${grupo.nome}:${termo}`} grupo={grupo} />
      ))}
    </section>
  )
}

function Grupo({ grupo: { nome, aba, achados } }: { grupo: GrupoDeAchados }) {
  const [todos, setTodos] = useState(false)
  const visiveis = todos ? achados : achados.slice(0, PRIMEIROS)
  const escondidos = achados.length - visiveis.length

  return (
    <div className="achados" data-aba={aba}>
      <h2>
        {nome} <span className="chip__quantos">{achados.length}</span>
      </h2>
      <ul className="escolhas">
        {visiveis.map((achado, i) => (
          <li key={i}>
            <a className="escolha" href={achado.endereco}>
              {achado.titulo}
              <span className="apagado achados__detalhe">{achado.detalhe}</span>
            </a>
          </li>
        ))}
      </ul>
      {escondidos > 0 && (
        <button type="button" className="botao botao--curto" onClick={() => setTodos(true)}>
          Mostrar mais {escondidos}
        </button>
      )}
    </div>
  )
}

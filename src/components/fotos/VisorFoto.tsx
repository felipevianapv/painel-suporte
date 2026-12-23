import { type KeyboardEvent, useState } from 'react'
import { explicarErro } from '../../db/db.ts'
import { Janela } from '../Janela.tsx'
import type { FotoNaTela } from './Fotos.tsx'
import { Imagem } from './Imagem.tsx'
import { LerTexto, type UsoDoTexto } from './LerTexto.tsx'

type Props = {
  fotos: FotoNaTela[]
  /** Posição da foto aberta. */
  posicao: number
  aoMudar: (posicao: number) => void
  aoExcluir: (id: string) => Promise<void>
  aoFechar: () => void
  uso?: UsoDoTexto
}

/** Foto ampliada, com setas, exclusão e leitura do texto. */
export function VisorFoto({ fotos, posicao, aoMudar, aoExcluir, aoFechar, uso }: Props) {
  /** Id da foto que está esperando o "Sim, excluir". */
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [desistiu, setDesistiu] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const foto = fotos[posicao]
  const nome = `Foto ${posicao + 1} de ${fotos.length}`

  function andar(passo: number) {
    const nova = posicao + passo
    if (nova >= 0 && nova < fotos.length) aoMudar(nova)
  }

  function usarTeclado(evento: KeyboardEvent) {
    // No texto lido, as setas são do cursor.
    if (evento.target instanceof HTMLTextAreaElement) return
    if (evento.key === 'ArrowLeft') andar(-1)
    if (evento.key === 'ArrowRight') andar(1)
  }

  async function excluir() {
    try {
      await aoExcluir(foto.id)
      if (fotos.length === 1) aoFechar()
      else aoMudar(Math.min(posicao, fotos.length - 2))
    } catch (e) {
      setErro(`Não consegui excluir. ${explicarErro(e)}`)
    }
    setConfirmando(null)
  }

  return (
    <Janela titulo={nome} aoFechar={aoFechar} aoApertarTecla={usarTeclado}>
      <Imagem imagem={foto.imagem} descricao={nome} className="visor__foto" />
      <div className="linha">
        {fotos.length > 1 && (
          <>
            <button
              type="button"
              className="botao"
              disabled={posicao === 0}
              onClick={() => andar(-1)}
            >
              ← Anterior
            </button>
            <button
              type="button"
              className="botao"
              disabled={posicao === fotos.length - 1}
              onClick={() => andar(1)}
            >
              Próxima →
            </button>
          </>
        )}
        {confirmando === foto.id ? (
          <>
            <span>Excluir esta foto de vez?</span>
            <button type="button" className="botao botao--perigo" onClick={() => void excluir()}>
              Sim, excluir
            </button>
            <button
              type="button"
              className="botao"
              autoFocus
              onClick={() => {
                setConfirmando(null)
                setDesistiu(true)
              }}
            >
              Não
            </button>
          </>
        ) : (
          <button
            type="button"
            className="botao"
            autoFocus={desistiu}
            onClick={() => setConfirmando(foto.id)}
          >
            Excluir foto
          </button>
        )}
      </div>
      {erro && (
        <p className="campo__erro" role="alert">
          {erro}
        </p>
      )}
      {/* A "key" recomeça a leitura do zero em cada foto. */}
      <LerTexto key={foto.id} imagem={foto.imagem} uso={uso} />
    </Janela>
  )
}

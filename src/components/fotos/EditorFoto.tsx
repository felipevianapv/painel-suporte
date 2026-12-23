import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { explicarErro } from '../../db/db.ts'
import {
  areaVisivel,
  canvasParaJpeg,
  desenharFoto,
  type Edicao,
  paraPixels,
  type Retangulo,
} from '../../lib/edicaoFoto.ts'
import { Janela } from '../Janela.tsx'

type Props = {
  arquivo: File
  /** Quantas fotos ainda vêm depois desta. */
  restantes: number
  aoGuardar: (imagem: Blob) => Promise<void>
  aoFechar: () => void
}

type Ponto = { x: number; y: number }

const PASSO_TECLADO = 0.02
/** Menor que isto foi um clique sem querer, não uma marcação. */
const MARCACAO_MINIMA = 0.01

const limitar = (valor: number, minimo: number, maximo: number) =>
  Math.min(maximo, Math.max(minimo, valor))

/** Recortar e tarjar antes de guardar. */
export function EditorFoto({ arquivo, restantes, aoGuardar, aoFechar }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inicioRef = useRef<Ponto | null>(null)
  const [foto, setFoto] = useState<ImageBitmap | null>(null)
  const [edicoes, setEdicoes] = useState<Edicao[]>([])
  /** De 0 a 1, em relação ao que está na tela. */
  const [marcacao, setMarcacao] = useState<Retangulo | null>(null)
  const [gravando, setGravando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let aberto = true
    createImageBitmap(arquivo).then(
      (pronta) => {
        if (aberto) setFoto(pronta)
        else pronta.close()
      },
      () => {
        if (aberto) setErro('Não consegui abrir esta imagem. Tente um print ou uma foto JPG ou PNG.')
      },
    )
    return () => {
      aberto = false
    }
  }, [arquivo])

  useEffect(() => {
    if (foto && canvasRef.current) desenharFoto(canvasRef.current, foto, edicoes)
  }, [foto, edicoes])

  function pontoDe(evento: PointerEvent<HTMLCanvasElement>): Ponto {
    const caixa = evento.currentTarget.getBoundingClientRect()
    return {
      x: limitar((evento.clientX - caixa.left) / caixa.width, 0, 1),
      y: limitar((evento.clientY - caixa.top) / caixa.height, 0, 1),
    }
  }

  function arrastar(evento: PointerEvent<HTMLCanvasElement>) {
    const inicio = inicioRef.current
    if (!inicio) return
    const fim = pontoDe(evento)
    const nova = {
      x: Math.min(inicio.x, fim.x),
      y: Math.min(inicio.y, fim.y),
      largura: Math.abs(fim.x - inicio.x),
      altura: Math.abs(fim.y - inicio.y),
    }
    const valeu = nova.largura > MARCACAO_MINIMA && nova.altura > MARCACAO_MINIMA
    setMarcacao(valeu ? nova : null)
  }

  /** Setas movem a marcação. Com Shift, mudam o tamanho. */
  function usarTeclado(evento: KeyboardEvent) {
    const passos: Record<string, Ponto> = {
      ArrowLeft: { x: -PASSO_TECLADO, y: 0 },
      ArrowRight: { x: PASSO_TECLADO, y: 0 },
      ArrowUp: { x: 0, y: -PASSO_TECLADO },
      ArrowDown: { x: 0, y: PASSO_TECLADO },
    }
    const passo = passos[evento.key]
    if (!passo) return
    evento.preventDefault()
    const m = marcacao ?? { x: 0.25, y: 0.25, largura: 0.5, altura: 0.5 }
    setMarcacao(
      evento.shiftKey
        ? {
            ...m,
            largura: limitar(m.largura + passo.x, PASSO_TECLADO, 1 - m.x),
            altura: limitar(m.altura + passo.y, PASSO_TECLADO, 1 - m.y),
          }
        : {
            ...m,
            x: limitar(m.x + passo.x, 0, 1 - m.largura),
            y: limitar(m.y + passo.y, 0, 1 - m.altura),
          },
    )
  }

  function aplicar(tipo: Edicao['tipo']) {
    if (!foto || !marcacao) return
    setEdicoes([...edicoes, { tipo, area: paraPixels(marcacao, areaVisivel(foto, edicoes)) }])
    setMarcacao(null)
  }

  async function guardar() {
    if (!canvasRef.current) return
    setGravando(true)
    setErro(null)
    try {
      await aoGuardar(await canvasParaJpeg(canvasRef.current))
    } catch (e) {
      setErro(`Não consegui guardar a foto. ${explicarErro(e)}`)
      setGravando(false)
    }
  }

  return (
    <Janela titulo="Preparar foto" aoFechar={aoFechar}>
      <p className="aviso">
        Recorte para tirar CNPJ, chave de acesso, nome de cliente e senha antes de guardar. O que não
        der para recortar, cubra com a tarja.
      </p>
      {restantes > 0 && (
        <p className="apagado">Depois desta, {restantes === 1 ? 'falta 1' : `faltam ${restantes}`}.</p>
      )}

      {foto && (
        <>
          <div className="editor">
            <canvas
              ref={canvasRef}
              className="editor__foto"
              tabIndex={0}
              role="application"
              aria-label="Foto. Arraste para marcar uma área. No teclado, as setas movem a marcação e Shift com setas muda o tamanho."
              onKeyDown={usarTeclado}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                inicioRef.current = pontoDe(e)
                setMarcacao(null)
              }}
              onPointerMove={arrastar}
              onPointerUp={() => (inicioRef.current = null)}
              onPointerCancel={() => (inicioRef.current = null)}
            />
            {marcacao && (
              <div
                className="editor__marcacao"
                style={{
                  left: `${marcacao.x * 100}%`,
                  top: `${marcacao.y * 100}%`,
                  width: `${marcacao.largura * 100}%`,
                  height: `${marcacao.altura * 100}%`,
                }}
              />
            )}
          </div>
          <p className="apagado" role="status">
            {marcacao
              ? 'Escolha o que fazer com a área marcada.'
              : 'Arraste na foto para marcar uma área.'}
          </p>
          <div className="linha">
            <button
              type="button"
              className="botao"
              disabled={!marcacao}
              onClick={() => aplicar('recorte')}
            >
              Recortar
            </button>
            <button
              type="button"
              className="botao"
              disabled={!marcacao}
              onClick={() => aplicar('tarja')}
            >
              Tarja preta
            </button>
            {marcacao ? (
              <button type="button" className="botao" onClick={() => setMarcacao(null)}>
                Limpar marcação
              </button>
            ) : (
              <button
                type="button"
                className="botao"
                disabled={edicoes.length === 0}
                onClick={() => setEdicoes(edicoes.slice(0, -1))}
              >
                Desfazer
              </button>
            )}
          </div>
        </>
      )}

      {erro && (
        <p className="aviso aviso--erro" role="alert">
          {erro}
        </p>
      )}
      <div className="linha">
        {/* Com uma área marcada e não aplicada, guardar deixaria o dado à mostra. */}
        <button
          type="button"
          className="botao botao--principal"
          disabled={!foto || gravando || marcacao !== null}
          onClick={() => void guardar()}
        >
          Guardar foto
        </button>
        {marcacao && <span className="apagado">Aplique ou limpe a marcação para guardar.</span>}
      </div>
    </Janela>
  )
}

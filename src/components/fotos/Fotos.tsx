import { useEffect, useRef, useState } from 'react'
import { EditorFoto } from './EditorFoto.tsx'
import { Imagem } from './Imagem.tsx'
import type { UsoDoTexto } from './LerTexto.tsx'
import { VisorFoto } from './VisorFoto.tsx'

export type FotoNaTela = { id: string; imagem: Blob }

type Props = {
  fotos: FotoNaTela[]
  aoAdicionar: (imagem: Blob) => Promise<void>
  aoExcluir: (id: string) => Promise<void>
  /** O que fazer com o texto lido da foto, além de copiar. */
  uso?: UsoDoTexto
}

/** O id não muda quando a fila anda, e assim o editor aberto não recomeça. */
function paraFila(arquivos: File[]) {
  return arquivos.map((arquivo) => ({ id: crypto.randomUUID(), arquivo }))
}

function imagensDe(dados: DataTransfer | null): File[] {
  return [...(dados?.files ?? [])].filter((arquivo) => arquivo.type.startsWith('image/'))
}

/**
 * Miniaturas e as três formas de adicionar: escolher, arrastar e colar.
 * Arrastar e colar valem no cartão ou formulário inteiro, não só na caixa.
 */
export function Fotos({ fotos, aoAdicionar, aoExcluir, uso }: Props) {
  const caixaRef = useRef<HTMLDivElement>(null)
  const campoRef = useRef<HTMLInputElement>(null)
  /** Imagens esperando a vez no editor. */
  const [fila, setFila] = useState<{ id: string; arquivo: File }[]>([])
  const [aberta, setAberta] = useState<number | null>(null)
  const [arrastando, setArrastando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    const area = caixaRef.current?.closest<HTMLElement>('form, .item')
    if (!area) return

    const fechado = () => area instanceof HTMLDetailsElement && !area.open
    const trazArquivo = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false

    function receber(imagens: File[]) {
      setAviso(imagens.length === 0 ? 'Só dá para anexar imagem (JPG, PNG ou WebP).' : null)
      setFila((atual) => [...atual, ...paraFila(imagens)])
    }

    function aoColar(e: ClipboardEvent) {
      const imagens = imagensDe(e.clipboardData)
      // Word e Excel copiam texto e imagem juntos. Num campo, vale o texto.
      const querTexto =
        e.target instanceof Element &&
        e.target.matches('input, textarea') &&
        e.clipboardData?.types.includes('text/plain')
      if (imagens.length === 0 || querTexto || fechado()) return
      e.preventDefault()
      receber(imagens)
    }

    function aoPassar(e: DragEvent) {
      if (trazArquivo(e) && !fechado()) setArrastando(true)
    }

    function aoSair(e: DragEvent) {
      if (!(e.relatedTarget instanceof Node && area?.contains(e.relatedTarget))) setArrastando(false)
    }

    function aoSoltar(e: DragEvent) {
      setArrastando(false)
      if (trazArquivo(e) && !fechado()) receber(imagensDe(e.dataTransfer))
    }

    area.addEventListener('paste', aoColar)
    area.addEventListener('dragover', aoPassar)
    area.addEventListener('dragleave', aoSair)
    area.addEventListener('drop', aoSoltar)
    return () => {
      area.removeEventListener('paste', aoColar)
      area.removeEventListener('dragover', aoPassar)
      area.removeEventListener('dragleave', aoSair)
      area.removeEventListener('drop', aoSoltar)
    }
  }, [])

  const proxima = () => setFila((atual) => atual.slice(1))

  return (
    <div ref={caixaRef} className={arrastando ? 'fotos fotos--arrastando' : 'fotos'}>
      {fotos.length > 0 && (
        <ul className="fotos__lista">
          {fotos.map((foto, i) => (
            <li key={foto.id}>
              <button type="button" className="miniatura" onClick={() => setAberta(i)}>
                <Imagem imagem={foto.imagem} descricao={`Ampliar foto ${i + 1}`} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={campoRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Fotos para anexar"
        onChange={(e) => {
          const escolhidas = [...(e.target.files ?? [])]
          setAviso(null)
          setFila((atual) => [...atual, ...paraFila(escolhidas)])
          e.target.value = '' // permite escolher o mesmo arquivo de novo
        }}
      />
      <div className="linha">
        <button type="button" className="botao" onClick={() => campoRef.current?.click()}>
          Adicionar foto
        </button>
        <span className="apagado">
          {arrastando ? 'Solte a imagem aqui.' : 'Ou arraste a imagem, ou cole com Ctrl+V.'}
        </span>
      </div>
      {aviso && (
        <p className="campo__erro" role="alert">
          {aviso}
        </p>
      )}

      {fila.length > 0 && (
        <EditorFoto
          key={fila[0].id}
          arquivo={fila[0].arquivo}
          restantes={fila.length - 1}
          aoGuardar={async (imagem) => {
            await aoAdicionar(imagem)
            proxima()
          }}
          aoFechar={proxima}
        />
      )}
      {aberta !== null && fotos[aberta] && (
        <VisorFoto
          fotos={fotos}
          posicao={aberta}
          aoMudar={setAberta}
          aoExcluir={aoExcluir}
          aoFechar={() => setAberta(null)}
          uso={
            uso && {
              rotulo: uso.rotulo,
              aoUsar: (texto) => {
                setAberta(null)
                uso.aoUsar(texto)
              },
            }
          }
        />
      )}
    </div>
  )
}

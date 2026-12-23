// Recorte e tarja. As edições ficam numa lista e a foto é redesenhada do zero
// a cada mudança. Por isso "Desfazer" é só tirar a última da lista.

export type Retangulo = { x: number; y: number; largura: number; altura: number }
/** Medidas em pixels da foto original. */
export type Edicao = { tipo: 'recorte' | 'tarja'; area: Retangulo }

const LADO_MAXIMO = 1600
const QUALIDADE_JPEG = 0.8

/** Pedaço da foto original que sobra depois dos recortes. */
export function areaVisivel(foto: ImageBitmap, edicoes: Edicao[]): Retangulo {
  const ultimo = edicoes.findLast((edicao) => edicao.tipo === 'recorte')
  return ultimo?.area ?? { x: 0, y: 0, largura: foto.width, altura: foto.height }
}

/** Converte a marcação, que vai de 0 a 1 na parte visível, em pixels da foto. */
export function paraPixels(marcacao: Retangulo, visivel: Retangulo): Retangulo {
  return {
    x: visivel.x + marcacao.x * visivel.largura,
    y: visivel.y + marcacao.y * visivel.altura,
    largura: marcacao.largura * visivel.largura,
    altura: marcacao.altura * visivel.altura,
  }
}

/**
 * Desenha a foto já recortada, tarjada e reduzida. O que aparece no canvas é
 * exatamente o que vai ser guardado: o que ficou fora ou embaixo da tarja não
 * vai junto.
 */
export function desenharFoto(canvas: HTMLCanvasElement, foto: ImageBitmap, edicoes: Edicao[]): void {
  const visivel = areaVisivel(foto, edicoes)
  const escala = Math.min(1, LADO_MAXIMO / Math.max(visivel.largura, visivel.altura))
  canvas.width = Math.max(1, Math.round(visivel.largura * escala))
  canvas.height = Math.max(1, Math.round(visivel.altura * escala))

  const pincel = canvas.getContext('2d')
  if (!pincel) throw new Error('O navegador não deixou desenhar a foto.')
  pincel.imageSmoothingQuality = 'high'
  // JPEG não tem fundo transparente: sem isto, ele viraria preto.
  pincel.fillStyle = '#fff'
  pincel.fillRect(0, 0, canvas.width, canvas.height)
  pincel.drawImage(
    foto,
    visivel.x,
    visivel.y,
    visivel.largura,
    visivel.altura,
    0,
    0,
    canvas.width,
    canvas.height,
  )

  pincel.fillStyle = '#000'
  for (const { tipo, area } of edicoes) {
    if (tipo !== 'tarja') continue
    // Arredonda para fora, para a beirada não ficar meio transparente.
    const x = Math.floor((area.x - visivel.x) * escala)
    const y = Math.floor((area.y - visivel.y) * escala)
    const fimX = Math.ceil((area.x + area.largura - visivel.x) * escala)
    const fimY = Math.ceil((area.y + area.altura - visivel.y) * escala)
    pincel.fillRect(x, y, fimX - x, fimY - y)
  }
}

export function canvasParaJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolver, recusar) => {
    canvas.toBlob(
      (imagem) => (imagem ? resolver(imagem) : recusar(new Error('Não consegui gerar a foto.'))),
      'image/jpeg',
      QUALIDADE_JPEG,
    )
  })
}

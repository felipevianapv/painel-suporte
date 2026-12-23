// JSON só guarda texto. Para a foto caber no backup, ela vira "base64": os
// mesmos bytes escritos com letras e números (fica uns 33% maior).

/** Foto para texto, no formato "data:image/jpeg;base64,...". */
export function imagemParaTexto(imagem: Blob): Promise<string> {
  return new Promise((resolver, recusar) => {
    const leitor = new FileReader()
    leitor.onload = () => resolver(String(leitor.result))
    leitor.onerror = () => recusar(leitor.error ?? new Error('Não consegui ler a foto.'))
    leitor.readAsDataURL(imagem)
  })
}

/** Texto de volta para foto. null = não é uma imagem que o app aceita. */
export function textoParaImagem(texto: string): Blob | null {
  const partes = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/.exec(texto)
  if (!partes) return null
  try {
    const bytes = Uint8Array.from(atob(partes[2]), (letra) => letra.charCodeAt(0))
    return new Blob([bytes], { type: partes[1] })
  } catch {
    return null
  }
}

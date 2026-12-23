// Lê o texto de uma foto aqui mesmo, no navegador (OCR), com o tesseract.js.
//
// Os endereços abaixo são só textos: nada é carregado até alguém pedir a
// leitura. O "?url" faz o Vite publicar estes arquivos junto com o app. Sem
// isso, a biblioteca buscaria tudo num site de fora.
import enderecoPortugues from '@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz?url'
import enderecoNucleo from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import enderecoWorker from 'tesseract.js/dist/worker.min.js?url'

export type Progresso = { etapa: string; parte: number }

const ETAPAS: Record<string, string> = {
  'loading tesseract core': 'Abrindo o leitor',
  'initializing tesseract': 'Abrindo o leitor',
  'loading language traineddata': 'Abrindo o português',
  'initializing api': 'Preparando',
  'recognizing text': 'Lendo a foto',
}

/** A biblioteca quer só a pasta: o nome do arquivo ela monta sozinha. */
const pastaDoPortugues = () => new URL('.', new URL(enderecoPortugues, window.location.href)).href

/** Nada sai do navegador e nada vem de outro site: tudo faz parte do app. */
export async function lerTextoDaFoto(
  imagem: Blob,
  aoAvancar: (progresso: Progresso) => void,
  sinal: AbortSignal,
): Promise<string> {
  const { createWorker, OEM } = (await import('tesseract.js')).default
  sinal.throwIfAborted()

  // Se o pacote de português não abre, o createWorker nunca responde: só
  // chama o errorHandler. Por isso o erro e o cancelamento entram na corrida.
  let interromper: (motivo: unknown) => void = () => undefined
  const interrompido = new Promise<never>((_, recusar) => {
    interromper = recusar
  })
  interrompido.catch(() => undefined)
  sinal.addEventListener('abort', () => interromper(sinal.reason), { once: true })

  const criando = createWorker('por', OEM.LSTM_ONLY, {
    workerPath: enderecoWorker,
    corePath: enderecoNucleo,
    langPath: pastaDoPortugues(),
    cacheMethod: 'none', // o navegador já guarda os arquivos do site
    workerBlobURL: false,
    logger: ({ status, progress }) =>
      aoAvancar({ etapa: ETAPAS[status] ?? 'Preparando', parte: progress }),
    errorHandler: (erro: unknown) => interromper(new Error(String(erro))),
  })

  try {
    const leitor = await Promise.race([criando, interrompido])
    const { data } = await Promise.race([leitor.recognize(imagem), interrompido])
    return data.text.trim()
  } finally {
    // Desliga o leitor, mesmo que ele só fique pronto depois do cancelamento.
    criando.then((leitor) => leitor.terminate()).catch(() => undefined)
  }
}

import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * Content-Security-Policy: a lista do que a página pode carregar. Tudo começa
 * proibido e só o necessário é liberado. Com "connect-src 'self'", mesmo um
 * código malicioso não consegue mandar os dados para outro site por aqui.
 */
function politicaDeSeguranca(emDesenvolvimento: boolean): string {
  // O "npm run dev" escreve scripts e estilos dentro da página para atualizar
  // a tela sozinho. A versão publicada não precisa disso.
  const extra = emDesenvolvimento ? " 'unsafe-inline'" : ''
  return [
    "default-src 'none'",
    `script-src 'self'${extra}`,
    `style-src 'self'${extra}`,
    "img-src 'self' blob:", // blob: são as fotos guardadas no navegador
    "worker-src 'self'", // o leitor de texto das fotos (OCR)
    "connect-src 'self'", // o pacote de português do OCR, que fica no próprio site
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')
}

function csp(): Plugin {
  let emDesenvolvimento = false
  return {
    name: 'painel-csp',
    configResolved(config) {
      emDesenvolvimento = config.command === 'serve' && !config.isProduction
    },
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: politicaDeSeguranca(emDesenvolvimento),
        },
        // Vem antes de tudo: a regra só vale para o que aparece depois dela.
        injectTo: 'head-prepend',
      },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // O Vite não coloca o .env em process.env sozinho quando lê este arquivo.
  // O loadEnv lê os dois: o arquivo .env e o process.env (que tem prioridade).
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    // Endereço onde o app fica. No GitHub Pages é "/<nome-do-repo>/".
    base: env.VITE_BASE || '/',
    plugins: [react(), csp()],
    build: {
      rolldownOptions: {
        output: {
          // O tesseract.js procura o idioma por este nome exato, sem o código
          // que o Vite costuma acrescentar.
          assetFileNames: ({ names }) =>
            names.includes('por.traineddata.gz')
              ? 'assets/por.traineddata.gz'
              : 'assets/[name]-[hash][extname]',
        },
      },
    },
  }
})

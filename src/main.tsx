import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { recarregar } from './db/estado.ts'
import { iniciarRota } from './lib/rota.ts'
import './styles/tema.css'
import './styles/layout.css'
import './styles/componentes.css'
import './styles/listas.css'
import './styles/animacoes.css'

// Antes de desenhar a tela, decide em qual aba o app abre.
iniciarRota()

// Lê o que está guardado. A tela abre sem esperar e se atualiza quando chegar.
void recarregar()

// Soltar um arquivo fora do lugar faria o navegador sair do painel para abri-lo.
for (const evento of ['dragover', 'drop'] as const) {
  window.addEventListener(evento, (e) => {
    if (e.dataTransfer?.types.includes('Files')) e.preventDefault()
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

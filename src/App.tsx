import { useEffect, useRef, useState } from 'react'
import { buscarAba } from './abas.ts'
import { MenuLateral } from './components/MenuLateral.tsx'
import { Topo } from './components/Topo.tsx'
import { useEstadoBanco } from './db/estado.ts'
import { AbaAnotacoes } from './features/anotacoes/AbaAnotacoes.tsx'
import { AbaBackup } from './features/backup/AbaBackup.tsx'
import { AbaChamada } from './features/chamada/AbaChamada.tsx'
import { AbaCola } from './features/cola/AbaCola.tsx'
import { AbaInicio } from './features/inicio/AbaInicio.tsx'
import { AbaLinks } from './features/links/AbaLinks.tsx'
import { AbaPlantao } from './features/plantao/AbaPlantao.tsx'
import { AbaRejeicoes } from './features/rejeicoes/AbaRejeicoes.tsx'
import { AbaWhatsapp } from './features/whatsapp/AbaWhatsapp.tsx'
import { estaEmBranco, FORMULARIO_VAZIO, type FormularioChamada } from './lib/montarChamada.ts'
import { guardarUltimaAba, linkDaAba, useAbaAtual, useItemDaUrl } from './lib/rota.ts'

export default function App() {
  const abaAtual = useAbaAtual()
  const itemAberto = useItemDaUrl()
  const { nome } = buscarAba(abaAtual)
  const { erro: erroDoBanco } = useEstadoBanco()
  const [menuAberto, setMenuAberto] = useState(false)
  // Ficam aqui, e não nas abas, para não perder o texto ao trocar de aba.
  const [chamada, setChamada] = useState(FORMULARIO_VAZIO)
  const [buscaGlobal, setBuscaGlobal] = useState('')
  const botaoMenuRef = useRef<HTMLButtonElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const abaAnterior = useRef(abaAtual)

  useEffect(() => {
    document.title = `${nome} | Painel de Suporte`
    guardarUltimaAba(abaAtual)

    // Ao trocar de aba, leva o foco para o título. Assim quem usa teclado
    // ou leitor de tela continua a partir do conteúdo novo.
    if (abaAnterior.current !== abaAtual) {
      abaAnterior.current = abaAtual
      // Se o endereço aponta para um item, quem leva o foco é o cartão dele.
      if (itemAberto) return
      window.scrollTo(0, 0)
      tituloRef.current?.focus({ preventScroll: true })
    }
  }, [abaAtual, nome, itemAberto])

  useEffect(() => {
    if (!menuAberto) return

    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key !== 'Escape') return
      setMenuAberto(false)
      botaoMenuRef.current?.focus()
    }

    window.addEventListener('keydown', aoApertarTecla)
    return () => window.removeEventListener('keydown', aoApertarTecla)
  }, [menuAberto])

  function gerarChamada(form: FormularioChamada) {
    const podeTrocar =
      estaEmBranco(chamada) ||
      window.confirm('O gerador de chamada já tem um texto preenchido. Trocar por este?')
    if (!podeTrocar) return
    setChamada(form)
    window.location.hash = linkDaAba('chamada')
  }

  return (
    <div className="app" data-aba={abaAtual}>
      {/* Um botão, e não um link: "#conteudo" no endereço trocaria de aba. */}
      <button type="button" className="botao pular" onClick={() => tituloRef.current?.focus()}>
        Pular para o conteúdo
      </button>
      <Topo
        menuAberto={menuAberto}
        aoAlternarMenu={() => setMenuAberto((aberto) => !aberto)}
        botaoMenuRef={botaoMenuRef}
      />
      <MenuLateral
        abaAtual={abaAtual}
        aberto={menuAberto}
        aoFechar={() => setMenuAberto(false)}
      />
      {/* A "key" recria a área ao trocar de aba, e assim a animação toca de novo. */}
      <main key={abaAtual} className="conteudo">
        <h1 ref={tituloRef} tabIndex={-1}>
          {nome}
        </h1>
        {erroDoBanco && (
          <p className="aviso aviso--erro aviso--topo" role="alert">
            {erroDoBanco} O painel abre, mas não consegue guardar nem importar nada.
          </p>
        )}
        {abaAtual === 'inicio' && <AbaInicio busca={buscaGlobal} aoBuscar={setBuscaGlobal} />}
        {abaAtual === 'links' && <AbaLinks itemAberto={itemAberto} />}
        {abaAtual === 'cola' && <AbaCola itemAberto={itemAberto} />}
        {abaAtual === 'rejeicoes' && (
          <AbaRejeicoes itemAberto={itemAberto} aoGerarChamada={gerarChamada} />
        )}
        {abaAtual === 'whatsapp' && <AbaWhatsapp itemAberto={itemAberto} />}
        {abaAtual === 'anotacoes' && <AbaAnotacoes itemAberto={itemAberto} />}
        {abaAtual === 'chamada' && <AbaChamada form={chamada} aoMudar={setChamada} />}
        {abaAtual === 'plantao' && <AbaPlantao />}
        {abaAtual === 'backup' && <AbaBackup />}
      </main>
    </div>
  )
}

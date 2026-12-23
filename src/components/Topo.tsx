import type { RefObject } from 'react'
import {
  dataCurtaEmCuiaba,
  dataEmCuiaba,
  horaEmCuiaba,
  useAgora,
} from '../lib/relogio.ts'
import { Icone } from './Icone.tsx'

type Props = {
  menuAberto: boolean
  aoAlternarMenu: () => void
  botaoMenuRef: RefObject<HTMLButtonElement | null>
}

export function Topo({ menuAberto, aoAlternarMenu, botaoMenuRef }: Props) {
  const agora = useAgora()

  return (
    <header className="topo">
      <button
        ref={botaoMenuRef}
        type="button"
        className="topo__botao-menu"
        aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={menuAberto}
        aria-controls="menu-lateral"
        onClick={aoAlternarMenu}
      >
        <Icone nome={menuAberto ? 'fechar' : 'menu'} />
      </button>
      <p className="topo__saudacao">Olá, Felipe</p>
      <time className="topo__relogio" dateTime={agora.toISOString()}>
        <span className="topo__data">{dataEmCuiaba(agora)}</span>
        <span className="topo__data-curta">{dataCurtaEmCuiaba(agora)}</span>
        <span className="topo__hora">{horaEmCuiaba(agora)}</span>
        <span className="topo__fuso">Cuiabá</span>
      </time>
    </header>
  )
}

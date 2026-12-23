import { ABAS, type AbaId } from '../abas.ts'
import { linkDaAba } from '../lib/rota.ts'
import { Icone } from './Icone.tsx'

type Props = {
  abaAtual: AbaId
  /** Só faz diferença no celular; no computador o menu está sempre visível. */
  aberto: boolean
  aoFechar: () => void
}

export function MenuLateral({ abaAtual, aberto, aoFechar }: Props) {
  return (
    <>
      <nav
        id="menu-lateral"
        className={aberto ? 'menu menu--aberto' : 'menu'}
        aria-label="Menu principal"
      >
        <p className="menu__titulo">Painel de Suporte</p>
        <ul className="menu__lista">
          {ABAS.map((aba) => (
            <li key={aba.id}>
              <a
                className="menu__link"
                data-aba={aba.id}
                href={linkDaAba(aba.id)}
                aria-current={aba.id === abaAtual ? 'page' : undefined}
                onClick={aoFechar}
              >
                <Icone nome={aba.id} />
                {aba.nome}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {/* Fundo escurecido do celular: tocar fora do menu fecha. */}
      {aberto && <div className="menu-fundo" onClick={aoFechar} />}
    </>
  )
}

import type { DonoFoto } from '../../db/tipos.ts'
import { type FotoNaTela, Fotos } from './Fotos.tsx'
import { FotosDoItem } from './FotosDoItem.tsx'
import type { UsoDoTexto } from './LerTexto.tsx'

type Props = {
  donoTipo: DonoFoto
  /** Sem id, o item ainda não existe: as fotos esperam o "Salvar". */
  donoId?: string
  novas: FotoNaTela[]
  aoMudarNovas: (mudar: (atuais: FotoNaTela[]) => FotoNaTela[]) => void
  uso?: UsoDoTexto
}

export function FotosDoFormulario({ donoTipo, donoId, novas, aoMudarNovas, uso }: Props) {
  return (
    <div className="campo">
      <strong>Fotos</strong>
      {donoId ? (
        <>
          <FotosDoItem donoTipo={donoTipo} donoId={donoId} uso={uso} />
          <p className="apagado">As fotos são guardadas na hora, mesmo que você cancele a edição.</p>
        </>
      ) : (
        <Fotos
          fotos={novas}
          aoAdicionar={async (imagem) =>
            aoMudarNovas((atuais) => [...atuais, { id: crypto.randomUUID(), imagem }])
          }
          aoExcluir={async (id) => aoMudarNovas((atuais) => atuais.filter((foto) => foto.id !== id))}
          uso={uso}
        />
      )}
    </div>
  )
}

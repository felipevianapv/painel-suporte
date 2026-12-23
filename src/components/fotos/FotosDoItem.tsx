import { useEffect, useState } from 'react'
import { listarFotos } from '../../db/db.ts'
import { apagarFoto, guardarFoto, useEstadoBanco } from '../../db/estado.ts'
import type { DonoFoto } from '../../db/tipos.ts'
import { type FotoNaTela, Fotos } from './Fotos.tsx'
import type { UsoDoTexto } from './LerTexto.tsx'

type Props = {
  donoTipo: DonoFoto
  donoId: string
  /** Troca o jeito de guardar, para quem precisa criar o item antes. */
  aoAdicionar?: (imagem: Blob) => Promise<void>
  uso?: UsoDoTexto
}

/** Fotos de um item que já existe. Adicionar e excluir valem na hora. */
export function FotosDoItem({ donoTipo, donoId, aoAdicionar, uso }: Props) {
  // As imagens não ficam na memória do app: cada item busca as suas. Os ids
  // dizem quando buscar de novo.
  const ids = (useEstadoBanco().fotosPorDono[donoId] ?? []).join()
  const [fotos, setFotos] = useState<FotoNaTela[]>([])

  useEffect(() => {
    let naTela = true
    const buscando = ids === '' ? Promise.resolve([]) : listarFotos(donoId)
    buscando
      .then((lidas) => {
        if (naTela) setFotos(lidas)
      })
      .catch(() => undefined) // o aviso geral do banco já aparece no topo
    return () => {
      naTela = false
    }
  }, [donoId, ids])

  return (
    <Fotos
      fotos={fotos}
      aoAdicionar={aoAdicionar ?? ((imagem) => guardarFoto(donoTipo, donoId, imagem))}
      aoExcluir={apagarFoto}
      uso={uso}
    />
  )
}

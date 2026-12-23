import { AvisoFiscal } from '../../components/AvisoFiscal.tsx'
import { CartaoItem, Selo } from '../../components/CartaoItem.tsx'
import { TelaVazia } from '../../components/TelaVazia.tsx'
import { TextoRotulado } from '../../components/TextoRotulado.tsx'
import { useEstadoBanco } from '../../db/estado.ts'

/** Só leitura: os casos vêm do arquivo e não têm id, por isso "caso:0". */
export function ListaCasos({ itemAberto }: { itemAberto: string | null }) {
  const { casos = [] } = useEstadoBanco().referencia
  if (casos.length === 0) return <TelaVazia />

  return casos.map((caso, i) => (
    <CartaoItem
      key={i}
      id={`caso-${i}`}
      titulo={caso.titulo}
      destacado={itemAberto === `caso:${i}`}
      selos={caso.fiscal && <Selo tipo="fiscal">FISCAL</Selo>}
    >
      {caso.fiscal && <AvisoFiscal />}
      <TextoRotulado rotulo="Lição" texto={caso.licao} copiar />
    </CartaoItem>
  ))
}

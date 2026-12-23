import { useEstadoBanco } from '../../db/estado.ts'
import { plural } from '../../lib/formato.ts'
import { Selo } from '../CartaoItem.tsx'

/** Avisa, com o cartão fechado, que o item tem foto. */
export function SeloFotos({ donoId }: { donoId: string }) {
  const quantas = useEstadoBanco().fotosPorDono[donoId]?.length ?? 0
  return quantas > 0 && <Selo>{plural(quantas, 'foto', 'fotos')}</Selo>
}

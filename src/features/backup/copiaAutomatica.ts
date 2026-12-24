import { lerTudo } from '../../db/db.ts'
import { baixar, montarBackup, nomeDaCopia } from '../../lib/backup.ts'

export type Copia = { arquivo: Blob; nome: string }

/** Backup do que existe agora. null quando ainda não há nada para guardar. */
export async function montarCopia(): Promise<Copia | null> {
  const dados = await lerTudo()
  if (Object.values(dados).every((lista) => lista.length === 0)) return null
  const agora = new Date()
  return { arquivo: await montarBackup(dados, agora), nome: nomeDaCopia(agora) }
}

export function baixarCopia({ arquivo, nome }: Copia): void {
  baixar(arquivo, nome)
}

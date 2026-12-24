import { lerTudo } from '../../db/db.ts'
import { baixar, montarBackup, nomeDaCopia } from '../../lib/backup.ts'
import { enderecoAtual } from '../../lib/endereco.ts'
import { contarDados } from './contagem.ts'

export type Copia = { arquivo: Blob; nome: string }

/** Backup do que existe agora. null quando ainda não há nada para guardar. */
export async function montarCopia(): Promise<Copia | null> {
  const dados = await lerTudo()
  if (Object.values(contarDados(dados)).every((quantos) => quantos === 0)) return null
  const agora = new Date()
  const endereco = enderecoAtual()
  return {
    arquivo: await montarBackup(dados, agora, endereco),
    nome: nomeDaCopia(agora, endereco),
  }
}

export function baixarCopia({ arquivo, nome }: Copia): void {
  baixar(arquivo, nome)
}

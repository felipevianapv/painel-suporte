import { useEstadoBanco } from '../db/estado.ts'
import { linkDaAba } from '../lib/rota.ts'

/** O que uma lista mostra quando não tem nada. */
export function TelaVazia({ dica }: { dica?: string }) {
  const { situacao, vazio } = useEstadoBanco()
  // Enquanto o banco abre ainda não dá para saber se está vazio.
  if (situacao === 'abrindo') return null

  return (
    <div className="cartao vazio">
      <p>Nada por aqui ainda.</p>
      {(vazio || !dica) && (
        <p className="vazio__dica">
          Vá em <a href={linkDaAba('backup')}>Backup &gt; Importar</a> e escolha o
          conteudo-privado.json.
        </p>
      )}
      {dica && <p className="vazio__dica">{dica}</p>}
    </div>
  )
}

export function NadaEncontrado() {
  return <p className="cartao vazio">Nada encontrado. Tente outra palavra ou limpe os filtros.</p>
}

import { ApagarTudo } from './ApagarTudo.tsx'
import { Espaco } from './Espaco.tsx'
import { Exportar } from './Exportar.tsx'
import { Importar } from './Importar.tsx'

export function AbaBackup() {
  return (
    <div className="pilha">
      <Importar />
      <Exportar />
      <Espaco />
      <ApagarTudo />
    </div>
  )
}

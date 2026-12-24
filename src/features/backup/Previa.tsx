import { plural } from '../../lib/formato.ts'
import type { LinhaPrevia } from './preverImportacao.ts'

/** Uma linha por seção: quanto há aqui, quanto vem no arquivo e o que muda. */
export function Previa({ linhas }: { linhas: LinhaPrevia[] }) {
  return (
    <ul className="previa">
      {linhas.map(({ secao, nome, numeros, efeito, diferentes, tom }) => (
        <li key={secao} className={`previa__linha previa__linha--${tom}`}>
          <strong>{nome}</strong>
          <span className="previa__numeros">{numeros}</span>
          <div className="previa__efeito">
            {efeito}
            {diferentes.length > 0 && (
              <details className="previa__diferentes">
                <summary>
                  {plural(
                    diferentes.length,
                    'tem texto diferente no arquivo. Fica o meu',
                    'têm texto diferente no arquivo. Ficam os meus',
                  )}
                </summary>
                <ul className="lista">
                  {diferentes.map((titulo, i) => (
                    <li key={i}>{titulo}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

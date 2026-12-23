import { useConteudo } from '../../lib/conteudo.ts'
import { marcarFeriado, useFeriado } from '../../lib/feriado.ts'
import { useAgora } from '../../lib/relogio.ts'
import {
  faixasDoDia,
  HORARIOS_PADRAO,
  statusAgora,
  type Faixa,
  type HorariosAtendimento,
} from '../../lib/statusAgora.ts'
import { AvaliadorPedido } from './AvaliadorPedido.tsx'
import { FaixaStatus } from './FaixaStatus.tsx'
import { DIAS, horaCheia } from './textos.ts'

const SEGUNDA_A_DOMINGO = [1, 2, 3, 4, 5, 6, 0]

const REGRAS_PADRAO = [
  'Plantão é só para emergência que para ou compromete a operação do cliente, com um profissional.',
  'Dúvida, treinamento, relatório e rejeição que não impede venda não entram.',
]

export function AbaPlantao() {
  const agora = useAgora()
  const feriado = useFeriado(agora)
  const { plantao } = useConteudo()
  const horarios = plantao ?? HORARIOS_PADRAO
  const status = statusAgora(agora, feriado, horarios)

  return (
    <div className="pilha">
      <FaixaStatus status={status}>
        <label className="opcao">
          <input
            type="checkbox"
            role="switch"
            checked={feriado}
            onChange={(e) => marcarFeriado(agora, e.target.checked)}
          />
          Hoje é feriado
        </label>
      </FaixaStatus>

      <AvaliadorPedido status={status} />

      <QuadroSemana hoje={status.diaSemana} feriado={feriado} horarios={horarios} />

      <section className="cartao cartao--petroleo" aria-labelledby="regras-titulo">
        <h2 id="regras-titulo">Regras do plantão</h2>
        <ul className="lista">
          {(plantao?.regras ?? REGRAS_PADRAO).map((regra) => (
            <li key={regra}>{regra}</li>
          ))}
        </ul>
        {plantao?.observacao_horario_hetosoft && (
          <p className="apagado">{plantao.observacao_horario_hetosoft}</p>
        )}
      </section>
    </div>
  )
}

type QuadroProps = { hoje: number; feriado: boolean; horarios: HorariosAtendimento }

function QuadroSemana({ hoje, feriado, horarios }: QuadroProps) {
  return (
    <section className="cartao cartao--roxo" aria-labelledby="semana-titulo">
      <h2 id="semana-titulo">Horários da semana</h2>
      <table className="tabela" aria-labelledby="semana-titulo">
        <thead>
          <tr>
            <th scope="col">Dia</th>
            <th scope="col">Expediente</th>
            <th scope="col">Plantão</th>
          </tr>
        </thead>
        <tbody>
          {SEGUNDA_A_DOMINGO.map((dia) => {
            const ehHoje = dia === hoje
            const faixas = faixasDoDia(dia, feriado && ehHoje, horarios)
            return (
              <tr key={dia} className={ehHoje ? 'tabela__hoje' : undefined}>
                <th scope="row">
                  {DIAS[dia]}
                  {ehHoje && (feriado ? ' (hoje, feriado)' : ' (hoje)')}
                </th>
                <td>{listarFaixas(faixas, 'expediente')}</td>
                <td>{listarFaixas(faixas, 'plantao')}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="apagado">
        Sábado conta como plantão o dia todo, mesmo das 08:00 às 12:00, quando o escritório abre.
      </p>
    </section>
  )
}

function listarFaixas(faixas: Faixa[], situacao: Faixa['situacao']): string {
  const textos = faixas
    .filter((f) => f.situacao === situacao)
    .map((f) => `${horaCheia(f.inicio)}–${horaCheia(f.fim)}`)
  return textos.join(', ') || '—'
}

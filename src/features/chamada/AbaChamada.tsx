import { AvisoFiscal } from '../../components/AvisoFiscal.tsx'
import { BotaoCopiar } from '../../components/BotaoCopiar.tsx'
import { CampoTexto, Marcar } from '../../components/Campos.tsx'
import { Opcoes } from '../../components/Opcoes.tsx'
import { useConteudo } from '../../lib/conteudo.ts'
import { detectarDadoSensivel, NOME_DADO_SENSIVEL } from '../../lib/detectarDadoSensivel.ts'
import {
  CAMPOS_PADRAO,
  comFiscal,
  comInstalacao,
  comMotivo,
  estaEmBranco,
  FORMULARIO_VAZIO,
  formularioDoExemplo,
  montarChamada,
  type CampoObrigatorio,
  type FormularioChamada,
} from '../../lib/montarChamada.ts'
import { Conferencia } from './Conferencia.tsx'
import { Modelos } from './Modelos.tsx'
import { SeletorMotivo } from './SeletorMotivo.tsx'

const NOME_CAMPO: Record<CampoObrigatorio, string> = {
  motivo: 'Motivo',
  tipoFrase: 'Tipo da frase',
  pedido: 'O que o cliente pediu ou relatou',
  tipoSolucao: 'Tipo da solução',
  oQueFiz: 'O que eu fiz',
}

type Props = {
  form: FormularioChamada
  aoMudar: (form: FormularioChamada) => void
}

export function AbaChamada({ form, aoMudar }: Props) {
  const { chamada: conteudo } = useConteudo()
  const { motivo, descricao, solucao, faltando, avisos } = montarChamada(form)

  const emBranco = estaEmBranco(form)

  // Só pinta de vermelho depois que a pessoa começou a preencher.
  function erroDe(campo: CampoObrigatorio): string | undefined {
    return !emBranco && faltando.includes(campo) ? 'Falta preencher.' : undefined
  }

  function faltaEm(campos: CampoObrigatorio[]): string {
    const nomes = campos.filter((campo) => faltando.includes(campo)).map((campo) => NOME_CAMPO[campo])
    return `Falta: ${nomes.join(', ')}`
  }

  function trocarTudo(novo: FormularioChamada) {
    if (emBranco || window.confirm('Trocar o que você preencheu?')) aoMudar(novo)
  }

  const sensiveis = detectarDadoSensivel(`${form.pedido}\n${form.oQueFiz}`)

  return (
    <div className="pilha">
      <section className="cartao" aria-labelledby="dados-titulo">
        <div className="saida__topo">
          <h2 id="dados-titulo">Dados da chamada</h2>
          <button
            type="button"
            className="botao"
            disabled={emBranco}
            onClick={() => aoMudar(FORMULARIO_VAZIO)}
          >
            Limpar
          </button>
        </div>

        <div className="linha">
          <Marcar
            rotulo="Assunto do PDV"
            marcado={form.assuntoPdv}
            aoMudar={(assuntoPdv) => aoMudar({ ...form, assuntoPdv })}
          />
          <Marcar
            rotulo="É fiscal"
            marcado={form.fiscal}
            aoMudar={(fiscal) => aoMudar(comFiscal(form, fiscal))}
          />
          <Marcar
            rotulo="Instalação feita por mim"
            marcado={form.instalacaoFeitaPorMim}
            aoMudar={(feita) => aoMudar(comInstalacao(form, feita))}
          />
        </div>

        {form.fiscal && <AvisoFiscal />}

        <Opcoes
          titulo={NOME_CAMPO.tipoFrase}
          opcoes={[
            { valor: 'SOLICITOU', rotulo: 'Solicitou' },
            { valor: 'RELATOU', rotulo: 'Relatou' },
          ]}
          escolhida={form.tipoFrase}
          aoEscolher={(tipoFrase) => aoMudar({ ...form, tipoFrase })}
          erro={erroDe('tipoFrase')}
        />
        <CampoTexto
          id="chamada-pedido"
          linhas={2}
          rotulo={NOME_CAMPO.pedido}
          valor={form.pedido}
          aoMudar={(pedido) => aoMudar({ ...form, pedido })}
          erro={erroDe('pedido')}
        />

        <Opcoes
          titulo={NOME_CAMPO.tipoSolucao}
          opcoes={[
            {
              valor: 'AUXILIADO',
              rotulo: 'Auxiliado em como...',
              desativada: form.instalacaoFeitaPorMim,
            },
            { valor: 'ORIENTADO', rotulo: 'Orientado...' },
            { valor: 'RESOLVIDO', rotulo: 'Resolvido...' },
            { valor: 'REALIZADA', rotulo: 'Realizada...' },
          ]}
          escolhida={form.tipoSolucao}
          aoEscolher={(tipoSolucao) => aoMudar({ ...form, tipoSolucao })}
          erro={erroDe('tipoSolucao')}
        />
        <CampoTexto
          id="chamada-solucao"
          linhas={2}
          rotulo={NOME_CAMPO.oQueFiz}
          valor={form.oQueFiz}
          aoMudar={(oQueFiz) => aoMudar({ ...form, oQueFiz })}
          erro={erroDe('oQueFiz')}
        />
        {form.fiscal && form.oQueFiz.trim() === '' && (
          <button
            type="button"
            className="botao botao--curto"
            onClick={() =>
              aoMudar({
                ...form,
                tipoSolucao: 'ORIENTADO',
                oQueFiz: 'a verificar com a contabilidade',
              })
            }
          >
            Usar sugestão: orientado a verificar com a contabilidade
          </button>
        )}
      </section>

      <SeletorMotivo
        motivo={form.motivo}
        fiscal={form.fiscal}
        conteudo={conteudo}
        erro={erroDe('motivo')}
        aoEscolher={(texto) => aoMudar(comMotivo(form, texto))}
        aoDigitar={(texto) => aoMudar({ ...form, motivo: texto })}
      />

      <section className="cartao cartao--petroleo" aria-labelledby="pronto-titulo">
        <div className="saida__topo">
          <h2 id="pronto-titulo">Texto pronto</h2>
          <BotaoCopiar
            principal
            rotulo="Copiar tudo"
            texto={`MOTIVO: ${motivo}\nDESCRICAO: ${descricao}\nSOLUCAO: ${solucao}`}
            desativado={faltando.length > 0}
          />
        </div>
        {sensiveis.length > 0 && (
          <p className="aviso">
            Parece ter dado de cliente no texto:{' '}
            {sensiveis.map((tipo) => NOME_DADO_SENSIVEL[tipo]).join(', ')}. Confira antes de copiar.
          </p>
        )}
        {avisos.map((aviso) => (
          <p key={aviso} className="aviso">
            {aviso}
          </p>
        ))}
        <Saida nome="Motivo" texto={motivo} falta={faltaEm(['motivo'])} neutro={emBranco} />
        <Saida
          nome="Descrição"
          texto={descricao}
          falta={faltaEm(['tipoFrase', 'pedido'])}
          neutro={emBranco}
        />
        <Saida
          nome="Solução"
          texto={solucao}
          falta={faltaEm(['tipoSolucao', 'oQueFiz'])}
          neutro={emBranco}
        />
      </section>

      <Conferencia padrao={conteudo?.campos_padrao ?? CAMPOS_PADRAO} />

      <Modelos form={form} aoUsar={trocarTudo} />

      {conteudo && conteudo.exemplos.length > 0 && (
        <section className="cartao cartao--roxo" aria-labelledby="exemplos-titulo">
          <h2 id="exemplos-titulo">Exemplos prontos</h2>
          <p className="apagado">Clique para preencher o formulário e depois troque pelos seus dados.</p>
          <ul className="escolhas">
            {conteudo.exemplos.map((exemplo) => (
              <li key={exemplo.descricao}>
                <button type="button" className="escolha" onClick={() => trocarTudo(formularioDoExemplo(exemplo))}>
                  {exemplo.descricao}
                  <span className="apagado">{exemplo.solucao}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

type SaidaProps = { nome: string; texto: string | null; falta: string; neutro: boolean }

function Saida({ nome, texto, falta, neutro }: SaidaProps) {
  return (
    <div className={texto === null && !neutro ? 'saida saida--erro' : 'saida'}>
      <div className="saida__topo">
        <h3>{nome}</h3>
        <BotaoCopiar texto={texto ?? ''} oQue={nome} desativado={texto === null} />
      </div>
      {texto === null ? (
        <p className={neutro ? 'apagado' : 'campo__erro'}>{falta}</p>
      ) : (
        <p className="saida__texto">{texto}</p>
      )}
    </div>
  )
}

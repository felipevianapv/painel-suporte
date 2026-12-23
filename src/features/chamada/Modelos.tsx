import { useState } from 'react'
import { AvisoDadoSensivel } from '../../components/AvisoDadoSensivel.tsx'
import { CampoTexto } from '../../components/Campos.tsx'
import { AcoesItem } from '../../components/CartaoItem.tsx'
import { explicarErro } from '../../db/db.ts'
import { excluirItem, salvarItem, useEstadoBanco } from '../../db/estado.ts'
import { baseNova } from '../../db/tipos.ts'
import { trechosSensiveis } from '../../lib/detectarDadoSensivel.ts'
import { normalizarTitulo } from '../../lib/mesclarConteudo.ts'
import { estaEmBranco, type FormularioChamada } from '../../lib/montarChamada.ts'

type Props = { form: FormularioChamada; aoUsar: (form: FormularioChamada) => void }

/** Preenchimentos que eu guardo para reaproveitar. */
export function Modelos({ form, aoUsar }: Props) {
  const { chamadasModelos } = useEstadoBanco().listas
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | undefined>()
  const [salvo, setSalvo] = useState<string | null>(null)
  const [perguntando, setPerguntando] = useState(false)
  const emBranco = estaEmBranco(form)
  const suspeitos = trechosSensiveis([nome, form.pedido, form.oQueFiz, form.motivo].join('\n'))

  async function salvar(guardarMesmoAssim = false) {
    const pronto = nome.trim()
    setSalvo(null)
    if (!pronto) return setErro('Dê um nome para o modelo.')
    if (chamadasModelos.some((m) => normalizarTitulo(m.nome) === normalizarTitulo(pronto))) {
      return setErro('Já existe um modelo com esse nome. Use outro nome ou exclua o antigo.')
    }
    if (suspeitos.length > 0 && !guardarMesmoAssim) return setPerguntando(true)
    setPerguntando(false)
    try {
      await salvarItem('chamadasModelos', { ...baseNova(), nome: pronto, formulario: form })
      setErro(undefined)
      setNome('')
      setSalvo(pronto)
    } catch (e) {
      setErro(`Não consegui salvar. ${explicarErro(e)}`)
    }
  }

  return (
    <section className="cartao" aria-labelledby="modelos-titulo">
      <h2 id="modelos-titulo">Meus modelos</h2>
      <form
        className="pilha"
        onSubmit={(e) => {
          e.preventDefault()
          void salvar()
        }}
      >
        <CampoTexto
          rotulo="Nome do modelo"
          valor={nome}
          aoMudar={(texto) => {
            setNome(texto)
            setErro(undefined)
          }}
          erro={erro}
          ajuda="Guarda o que está preenchido acima. Tire os dados do cliente antes."
        />
        {perguntando && suspeitos.length > 0 && (
          <AvisoDadoSensivel
            trechos={suspeitos}
            aoGuardar={() => void salvar(true)}
            aoVoltar={() => {
              setPerguntando(false)
              document.getElementById('chamada-pedido')?.focus()
            }}
          />
        )}
        <div className="linha">
          <button type="submit" className="botao botao--principal" disabled={emBranco}>
            Salvar como modelo
          </button>
          <span role="status">{salvo && `Modelo "${salvo}" salvo.`}</span>
        </div>
      </form>

      {chamadasModelos.map((modelo) => (
        <div key={modelo.id} className="saida modelo">
          <div>
            <h3>{modelo.nome}</h3>
            <p className="apagado texto">{modelo.formulario.pedido}</p>
          </div>
          <div className="linha">
            <button type="button" className="botao" onClick={() => aoUsar(modelo.formulario)}>
              Usar<span className="so-leitor"> {modelo.nome}</span>
            </button>
            <AcoesItem
              oQue={modelo.nome}
              aoExcluir={() => excluirItem('chamadasModelos', modelo.id)}
            />
          </div>
        </div>
      ))}
    </section>
  )
}

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AvisoDadoSensivel } from '../../components/AvisoDadoSensivel.tsx'
import { CampoTexto, Marcar } from '../../components/Campos.tsx'
import { FotosDoItem } from '../../components/fotos/FotosDoItem.tsx'
import { explicarErro } from '../../db/db.ts'
import { guardarFoto, salvarItem, useSegurarAtualizacao } from '../../db/estado.ts'
import type { Anotacao } from '../../db/tipos.ts'
import { trechosSensiveis } from '../../lib/detectarDadoSensivel.ts'
import { separarTags } from '../../lib/formato.ts'
import { type Campos, camposDe, guardarRascunho, tituloDe } from './rascunho.ts'

const ESPERA_MS = 800

type Situacao =
  | 'parado'
  | 'digitando'
  | 'salvando'
  | 'salvo'
  /** Achou dado de cliente e mostra o aviso. */
  | 'perguntando'
  /** Escolhi "Voltar e editar" e ainda não mudei nada. */
  | 'revendo'
  | 'erro'

const TEXTO_SITUACAO: Record<Situacao, string> = {
  parado: 'Salva sozinha quando você para de digitar.',
  digitando: 'Digitando...',
  salvando: 'Salvando...',
  salvo: 'Salvo',
  perguntando: 'Ainda não salvei a última mudança.',
  revendo: 'Ainda não salvei a última mudança.',
  erro: '',
}

const textoDe = ({ titulo, texto, tags }: Campos) => [titulo, texto, tags].join('\n')

type Props = {
  anotacao: Anotacao
  /** false = nota nova, que só entra no banco quando tiver alguma coisa. */
  jaExiste: boolean
  /** Texto que não chegou a ser salvo da última vez. */
  rascunho?: Campos
  aoFechar: () => void
}

export function EditorAnotacao({ anotacao, jaExiste, rascunho, aoFechar }: Props) {
  useSegurarAtualizacao()
  const [campos, setCampos] = useState(rascunho ?? camposDe(anotacao))
  const [situacao, setSituacao] = useState<Situacao>('parado')
  const [erro, setErro] = useState('')
  /** O que já estava guardado, ou que eu mandei guardar, não pergunta de novo. */
  const [aceitos, setAceitos] = useState(() => trechosSensiveis(textoDe(camposDe(anotacao))))
  const guardados = useRef(camposDe(anotacao))
  const existe = useRef(jaExiste)
  const formRef = useRef<HTMLFormElement>(null)

  const suspeitos = trechosSensiveis(textoDe(campos)).filter((t) => !aceitos.includes(t))

  function montar({ titulo, texto, tags, fixada }: Campos): Anotacao {
    return {
      ...anotacao,
      titulo: tituloDe({ titulo, texto }),
      texto,
      tags: separarTags(tags),
      fixada,
    }
  }

  function mudou(): boolean {
    const antes = guardados.current
    return (Object.keys(campos) as (keyof Campos)[]).some((campo) => campos[campo] !== antes[campo])
  }

  /** Nota nova sem nada escrito não vira registro. */
  function nadaParaSalvar(): boolean {
    return !mudou() || (!existe.current && textoDe(campos).trim() === '')
  }

  /** Devolve true se não sobrou nada por salvar. */
  async function gravar(aceitar = false): Promise<boolean> {
    if (nadaParaSalvar()) {
      guardarRascunho(null)
      setSituacao(existe.current ? 'salvo' : 'parado')
      return true
    }
    if (suspeitos.length > 0 && !aceitar) {
      setSituacao('perguntando')
      return false
    }
    if (aceitar) setAceitos([...aceitos, ...suspeitos])
    setSituacao('salvando')
    try {
      await salvarItem('anotacoes', montar(campos))
      guardados.current = campos
      existe.current = true
      guardarRascunho(null)
      // Se voltou a digitar enquanto gravava, continua "digitando".
      setSituacao((atual) => (atual === 'salvando' ? 'salvo' : atual))
      return true
    } catch (e) {
      setErro(explicarErro(e))
      setSituacao('erro')
      return false
    }
  }

  const gravarAgora = useEffectEvent(() => void gravar())

  // Espera parar de digitar. Cada tecla recomeça a contagem.
  useEffect(() => {
    const espera = window.setTimeout(gravarAgora, ESPERA_MS)
    return () => window.clearTimeout(espera)
  }, [campos])

  /** Saiu no meio da espera: salva já ou, se precisa perguntar, guarda na memória. */
  const aoSair = useEffectEvent((): boolean => {
    guardarRascunho(null)
    if (nadaParaSalvar()) return true
    const preso = { anotacao, jaExiste: existe.current, campos }
    if (suspeitos.length > 0) {
      guardarRascunho(preso)
      return false
    }
    salvarItem('anotacoes', montar(campos)).catch(() => guardarRascunho(preso))
    return true
  })

  useEffect(() => {
    formRef.current?.querySelector('input')?.focus()
    const aoEsconder = () => {
      if (document.visibilityState === 'hidden') aoSair()
    }
    const aoFecharPagina = (evento: BeforeUnloadEvent) => {
      if (!aoSair()) evento.preventDefault() // o navegador pergunta se quer sair
    }
    document.addEventListener('visibilitychange', aoEsconder)
    window.addEventListener('beforeunload', aoFecharPagina)
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder)
      window.removeEventListener('beforeunload', aoFecharPagina)
      aoSair()
    }
  }, [])

  function mudar(parte: Partial<Campos>) {
    setCampos({ ...campos, ...parte })
    setSituacao('digitando')
  }

  async function adicionarFoto(imagem: Blob) {
    // A foto precisa de uma nota no banco para se ligar.
    if (!existe.current) {
      await salvarItem('anotacoes', montar(guardados.current))
      existe.current = true
    }
    await guardarFoto('anotacoes', anotacao.id, imagem)
  }

  return (
    <form
      ref={formRef}
      className="cartao"
      aria-label="Editar anotação"
      onSubmit={(e) => {
        e.preventDefault()
        void gravar().then((tudoSalvo) => tudoSalvo && aoFechar())
      }}
    >
      <CampoTexto rotulo="Título" valor={campos.titulo} aoMudar={(titulo) => mudar({ titulo })} />
      <CampoTexto
        rotulo="Texto"
        linhas={8}
        valor={campos.texto}
        aoMudar={(texto) => mudar({ texto })}
      />
      <CampoTexto
        rotulo="Tags"
        valor={campos.tags}
        aoMudar={(tags) => mudar({ tags })}
        ajuda="Separe com vírgula."
      />
      <Marcar
        rotulo="Fixar no topo"
        marcado={campos.fixada}
        aoMudar={(fixada) => mudar({ fixada })}
      />
      <FotosDoItem
        donoTipo="anotacoes"
        donoId={anotacao.id}
        aoAdicionar={adicionarFoto}
        uso={{
          rotulo: 'Colocar na anotação',
          aoUsar: (lido) => mudar({ texto: [campos.texto, lido].filter(Boolean).join('\n') }),
        }}
      />

      {situacao === 'perguntando' && suspeitos.length > 0 && (
        <AvisoDadoSensivel
          trechos={suspeitos}
          aoGuardar={() => void gravar(true)}
          aoVoltar={() => {
            setSituacao('revendo')
            formRef.current?.querySelector('textarea')?.focus()
          }}
        />
      )}
      {situacao === 'erro' && (
        <p className="aviso aviso--erro" role="alert">
          Não consegui salvar. {erro}
        </p>
      )}
      <div className="linha">
        <button type="submit" className="botao botao--principal">
          Concluir
        </button>
        <span role="status" className={situacao === 'salvo' ? 'salvo' : 'apagado'}>
          {TEXTO_SITUACAO[situacao]}
        </span>
      </div>
    </form>
  )
}

import { useState } from 'react'
import { CampoTexto, Marcar } from '../../components/Campos.tsx'
import { FormularioItem } from '../../components/FormularioItem.tsx'
import type { FotoNaTela } from '../../components/fotos/Fotos.tsx'
import { FotosDoFormulario } from '../../components/fotos/FotosDoFormulario.tsx'
import { Opcoes } from '../../components/Opcoes.tsx'
import { salvarItemComFotos } from '../../db/estado.ts'
import { baseNova, type Rejeicao } from '../../db/tipos.ts'

const TIPOS = [
  { valor: 'NF-e', rotulo: 'NF-e' },
  { valor: 'NFC-e', rotulo: 'NFC-e' },
  { valor: 'outro', rotulo: 'Outro' },
]

export function FormularioRejeicao({ item, aoFechar }: { item?: Rejeicao; aoFechar: () => void }) {
  const [codigo, setCodigo] = useState(item?.codigo ?? '')
  const [mensagem, setMensagem] = useState(item?.mensagem ?? '')
  const [causa, setCausa] = useState(item?.causa ?? '')
  const [orientacao, setOrientacao] = useState(item?.orientacao ?? '')
  const [tipo, setTipo] = useState(item?.tipo ?? '')
  const [fiscal, setFiscal] = useState(item?.fiscal ?? false)
  const [origem, setOrigem] = useState(item?.origem ?? 'Eu')
  const [fotosNovas, setFotosNovas] = useState<FotoNaTela[]>([])

  function usarComoMensagem(lido: string) {
    const podeTrocar =
      mensagem.trim() === '' || window.confirm('Trocar a mensagem que já está no campo?')
    if (podeTrocar) setMensagem(lido.replace(/\s+/g, ' '))
  }

  async function salvar() {
    const pronto = {
      ...(item ?? baseNova()),
      codigo: codigo.trim(),
      mensagem: mensagem.trim(),
      causa: causa.trim(),
      orientacao: orientacao.trim(),
      tipo,
      fiscal,
      origem: origem.trim() || 'Eu',
    }
    await salvarItemComFotos(
      'rejeicoes',
      pronto,
      fotosNovas.map((foto) => foto.imagem),
    )
    aoFechar()
  }

  return (
    <FormularioItem
      itemId={item?.id}
      titulo={item ? 'Editar erro' : 'Cadastrar erro novo'}
      faltando={mensagem.trim() ? [] : ['Mensagem']}
      textos={[codigo, mensagem, causa, orientacao, origem]}
      aoSalvar={salvar}
      aoCancelar={aoFechar}
    >
      <CampoTexto rotulo="Código" valor={codigo} aoMudar={setCodigo} />
      <CampoTexto rotulo="Mensagem" valor={mensagem} aoMudar={setMensagem} linhas={2} />
      <Opcoes titulo="Tipo de nota" opcoes={TIPOS} escolhida={tipo} aoEscolher={setTipo} />
      <CampoTexto rotulo="Causa" valor={causa} aoMudar={setCausa} linhas={2} />
      <CampoTexto
        rotulo="Solução ou orientação"
        valor={orientacao}
        aoMudar={setOrientacao}
        linhas={3}
      />
      <Marcar rotulo="É fiscal" marcado={fiscal} aoMudar={setFiscal} />
      <CampoTexto
        rotulo="Origem"
        valor={origem}
        aoMudar={setOrigem}
        ajuda="De onde veio essa informação."
      />
      <FotosDoFormulario
        donoTipo="rejeicoes"
        donoId={item?.id}
        novas={fotosNovas}
        aoMudarNovas={setFotosNovas}
        uso={{ rotulo: 'Usar como mensagem do erro', aoUsar: usarComoMensagem }}
      />
    </FormularioItem>
  )
}

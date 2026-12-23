import { useState } from 'react'
import { Chips } from '../../components/Campos.tsx'
import { useEstadoBanco } from '../../db/estado.ts'
import type { FormularioChamada } from '../../lib/montarChamada.ts'
import { ListaCasos } from './ListaCasos.tsx'
import { ListaMensagensSistema } from './ListaMensagensSistema.tsx'
import { ListaRejeicoes } from './ListaRejeicoes.tsx'

type Parte = 'rejeicoes' | 'sistema' | 'casos'

type Props = {
  itemAberto: string | null
  aoGerarChamada: (form: FormularioChamada) => void
}

export function AbaRejeicoes({ itemAberto, aoGerarChamada }: Props) {
  const { listas, referencia } = useEstadoBanco()
  const [escolhida, setEscolhida] = useState<Parte | null>(null)

  // Vindo da busca global, abre na parte onde o item está.
  let daUrl: Parte = 'rejeicoes'
  if (listas.mensagensSistema.some((m) => m.id === itemAberto)) daUrl = 'sistema'
  if (itemAberto?.startsWith('caso:')) daUrl = 'casos'
  const parte = escolhida ?? daUrl

  const partes = [
    { valor: 'rejeicoes', rotulo: 'Rejeições', quantos: listas.rejeicoes.length },
    { valor: 'sistema', rotulo: 'Mensagens do sistema', quantos: listas.mensagensSistema.length },
    { valor: 'casos', rotulo: 'Casos reais', quantos: referencia.casos?.length ?? 0 },
  ] as const

  return (
    <div className="pilha">
      <p className="aviso">
        Não clique em Enviar/Validar de novo sem corrigir. Consultar só lê da SEFAZ. "NF-e não consta
        na base" em nota rejeitada é esperado.
      </p>
      <Chips
        rotulo="Parte da aba"
        opcoes={partes}
        atual={parte}
        aoMudar={setEscolhida}
      />
      <h2 className="so-leitor">{partes.find(({ valor }) => valor === parte)?.rotulo}</h2>
      {parte === 'rejeicoes' && (
        <ListaRejeicoes itemAberto={itemAberto} aoGerarChamada={aoGerarChamada} />
      )}
      {parte === 'sistema' && <ListaMensagensSistema itemAberto={itemAberto} />}
      {parte === 'casos' && <ListaCasos itemAberto={itemAberto} />}
    </div>
  )
}

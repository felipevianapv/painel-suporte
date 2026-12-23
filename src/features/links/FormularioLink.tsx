import { useState } from 'react'
import { CampoTexto } from '../../components/Campos.tsx'
import { FormularioItem } from '../../components/FormularioItem.tsx'
import { salvarItem } from '../../db/estado.ts'
import { baseNova, type Link } from '../../db/tipos.ts'
import { ehUrlSegura } from '../../lib/lerArquivo.ts'

type Props = { item?: Link; links: Link[]; grupos: string[]; aoFechar: () => void }

export function FormularioLink({ item, links, grupos, aoFechar }: Props) {
  const [nome, setNome] = useState(item?.nome ?? '')
  const [url, setUrl] = useState(item?.url ?? '')
  const [grupo, setGrupo] = useState(item?.grupo ?? '')
  const [nota, setNota] = useState(item?.nota ?? '')

  const urlBoa = ehUrlSegura(url.trim())
  const faltando: string[] = []
  if (!nome.trim()) faltando.push('Nome')
  if (!urlBoa) faltando.push('Endereço começando com http:// ou https://')

  async function salvar() {
    await salvarItem('links', {
      // Link novo entra no fim da lista.
      ...(item ?? { ...baseNova(), ordem: Math.max(-1, ...links.map((l) => l.ordem)) + 1 }),
      nome: nome.trim(),
      url: url.trim(),
      grupo: grupo.trim(),
      nota: nota.trim(),
    })
    aoFechar()
  }

  return (
    <FormularioItem
      itemId={item?.id}
      titulo={item ? 'Editar link' : 'Novo link'}
      faltando={faltando}
      textos={[nome, url, grupo, nota]}
      aoSalvar={salvar}
      aoCancelar={aoFechar}
    >
      <CampoTexto rotulo="Nome" valor={nome} aoMudar={setNome} />
      <CampoTexto
        rotulo="Endereço (URL)"
        valor={url}
        aoMudar={setUrl}
        ajuda="Precisa começar com http:// ou https://"
        erro={
          url.trim() !== '' && !urlBoa ? 'O endereço precisa começar com http:// ou https://' : undefined
        }
      />
      <CampoTexto
        rotulo="Grupo"
        valor={grupo}
        aoMudar={setGrupo}
        sugestoes={grupos}
        ajuda="Ex.: Fiscal, Estudo. Pode ficar em branco."
      />
      <CampoTexto rotulo="Nota curta" valor={nota} aoMudar={setNota} />
    </FormularioItem>
  )
}

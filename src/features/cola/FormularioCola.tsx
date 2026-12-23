import { useState } from 'react'
import { CampoTexto, Marcar } from '../../components/Campos.tsx'
import { FormularioItem } from '../../components/FormularioItem.tsx'
import type { FotoNaTela } from '../../components/fotos/Fotos.tsx'
import { FotosDoFormulario } from '../../components/fotos/FotosDoFormulario.tsx'
import { salvarItemComFotos } from '../../db/estado.ts'
import { baseNova, type ItemCola } from '../../db/tipos.ts'
import { separarLinhas, separarTags } from '../../lib/formato.ts'

type Props = { item?: ItemCola; categorias: string[]; aoFechar: () => void }

export function FormularioCola({ item, categorias, aoFechar }: Props) {
  const [categoria, setCategoria] = useState(item?.categoria ?? '')
  const [titulo, setTitulo] = useState(item?.titulo ?? '')
  const [tela, setTela] = useState(item?.tela ?? '')
  const [passos, setPassos] = useState(item?.passos.join('\n') ?? '')
  const [cuidados, setCuidados] = useState(item?.cuidados ?? '')
  const [tags, setTags] = useState(item?.tags.join(', ') ?? '')
  const [fiscal, setFiscal] = useState(item?.fiscal ?? false)
  const [fotosNovas, setFotosNovas] = useState<FotoNaTela[]>([])

  async function salvar() {
    const pronto = {
      ...(item ?? baseNova()),
      categoria: categoria.trim(),
      titulo: titulo.trim(),
      tela: tela.trim(),
      passos: separarLinhas(passos),
      cuidados: cuidados.trim(),
      tags: separarTags(tags),
      fiscal,
    }
    await salvarItemComFotos(
      'cola',
      pronto,
      fotosNovas.map((foto) => foto.imagem),
    )
    aoFechar()
  }

  return (
    <FormularioItem
      itemId={item?.id}
      titulo={item ? 'Editar item' : 'Novo item'}
      faltando={titulo.trim() ? [] : ['Título']}
      textos={[titulo, categoria, tela, passos, cuidados, tags]}
      aoSalvar={salvar}
      aoCancelar={aoFechar}
    >
      <CampoTexto rotulo="Título" valor={titulo} aoMudar={setTitulo} />
      <CampoTexto
        rotulo="Categoria"
        valor={categoria}
        aoMudar={setCategoria}
        sugestoes={categorias}
      />
      <CampoTexto rotulo="Tela (código F1)" valor={tela} aoMudar={setTela} />
      <CampoTexto
        rotulo="Passos"
        valor={passos}
        aoMudar={setPassos}
        linhas={6}
        ajuda="Um passo por linha. A numeração entra sozinha."
      />
      <CampoTexto rotulo="Cuidados" valor={cuidados} aoMudar={setCuidados} linhas={2} />
      <CampoTexto rotulo="Tags" valor={tags} aoMudar={setTags} ajuda="Separe com vírgula." />
      <Marcar rotulo="É fiscal" marcado={fiscal} aoMudar={setFiscal} />
      <FotosDoFormulario
        donoTipo="cola"
        donoId={item?.id}
        novas={fotosNovas}
        aoMudarNovas={setFotosNovas}
      />
    </FormularioItem>
  )
}

import type { AbaId } from '../abas.ts'

export type NomeIcone = AbaId | 'menu' | 'fechar' | 'estrela'

// Desenho de cada ícone (SVG de 24x24, só traços).
const TRACOS: Record<NomeIcone, string> = {
  inicio: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6',
  links:
    'M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.1-1.1',
  cola: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  rejeicoes: 'M12 4 2.5 20h19zM12 10v4.5M12 17.4v.1',
  chamada: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  whatsapp: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  plantao: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.5V12l3 2',
  anotacoes: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5',
  backup: 'M12 3v11M7.5 10l4.5 4.5 4.5-4.5M4 16v4h16v-4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  fechar: 'M6 6l12 12M18 6 6 18',
  estrela: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z',
}

export function Icone({ nome }: { nome: NomeIcone }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRACOS[nome]} />
    </svg>
  )
}

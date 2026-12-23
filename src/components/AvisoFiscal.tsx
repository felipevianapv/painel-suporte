export const TEXTO_FISCAL =
  'Fiscal: suporte só diagnostica. Correção é da contabilidade do cliente.'

export function AvisoFiscal() {
  return <p className="aviso">{TEXTO_FISCAL}</p>
}

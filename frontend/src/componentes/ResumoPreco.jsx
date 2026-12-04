import { TAXA_PLATAFORMA, formatarMoeda } from '../utils/formatar'
import { formatarNoites } from '../utils/datas'

// Exportada para a Reserva gravar no banco exatamente os valores que este resumo mostra
export const calcularValores = (preco, noites) => {
  const valorDiarias = preco * noites
  return { valorDiarias, taxa: TAXA_PLATAFORMA, total: valorDiarias + TAXA_PLATAFORMA }
}

export default function ResumoPreco({ preco, noites, destaque = false }) {
  if (noites <= 0) return <p className="text-sm text-gray-500">Escolha as datas para ver o valor total.</p>
  const { valorDiarias, taxa, total } = calcularValores(preco, noites)
  return (
    <div className="space-y-2 text-sm text-gray-600">
      <p className="flex justify-between">
        <span>
          {formatarMoeda(preco)} x {formatarNoites(noites)}
        </span>
        <span>{formatarMoeda(valorDiarias)}</span>
      </p>
      <p className="flex justify-between">
        <span>Taxa da plataforma</span>
        <span>{formatarMoeda(taxa)}</span>
      </p>
      <p className={`flex justify-between font-extrabold text-texto ${destaque ? 'text-lg border-t border-gray-200 pt-3' : 'text-base'}`}>
        <span>Total</span>
        <span className={destaque ? 'text-primaria' : ''}>{formatarMoeda(total)}</span>
      </p>
    </div>
  )
}

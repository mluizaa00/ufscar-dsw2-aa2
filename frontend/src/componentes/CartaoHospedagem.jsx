import { Link } from 'react-router-dom'
import { formatarDistancia, formatarMoeda } from '../utils/formatar'
import { NotaResumo } from './Estrelas'

export default function CartaoHospedagem({ hospedagem, busca }) {
  return (
    <Link to={`/hospedagens/${hospedagem.id}${busca}`} className="cartao overflow-hidden hover:shadow-md transition">
      <div className={`h-40 ${hospedagem.cor} flex items-center justify-center text-6xl`}>{hospedagem.emoji}</div>
      <div className="p-4">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-bold text-lg">{hospedagem.nome}</h3>
          <NotaResumo avaliacoes={hospedagem.avaliacoesResumo} />
        </div>
        <p className="text-sm text-gray-500">
          {formatarDistancia(hospedagem.distanciaKm)} · {hospedagem.bairro} · {hospedagem.resumo}
        </p>
        <p className="mt-3">
          <span className="text-xl font-extrabold text-primaria">{formatarMoeda(hospedagem.preco)}</span>{' '}
          <span className="text-sm text-gray-500">/noite</span>
        </p>
      </div>
    </Link>
  )
}

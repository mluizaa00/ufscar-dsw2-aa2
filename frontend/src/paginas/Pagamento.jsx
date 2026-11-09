import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import { useRequisicao } from '../hooks/useRequisicao'
import { Carregando, MensagemErro } from '../componentes/Estados'
import { carregarReservaDoUsuario } from '../servicos/consultas'
import { PAGAMENTOS, emojiPet, formatarMoeda } from '../utils/formatar'
import { formatarNoites, formatarPeriodo } from '../utils/datas'

export default function Pagamento() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const { dados: reserva, carregando, erro, recarregar } = useRequisicao(`reserva-${id}`, (sinal) => carregarReservaDoUsuario(usuario.id, id, sinal))

  if (erro) return <MensagemErro erro={erro} aoTentarDeNovo={recarregar} />
  if (carregando) return <Carregando />

  const anfitriao = reserva.hospedagem.anfitriao.split(' ')[0]

  return (
    <main className="max-w-lg mx-auto px-4 py-10">
      <div className="cartao shadow-md p-6 md:p-8 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-primaria-clara flex items-center justify-center text-4xl">✅</div>
        <h1 className="text-2xl md:text-3xl font-extrabold mt-4">Pagamento aprovado!</h1>
        <p className="text-gray-500 mt-2">
          Sua reserva na <strong className="text-texto">{reserva.hospedagem.nome}</strong> está confirmada. {anfitriao} já foi avisado(a).
        </p>

        <div className="bg-fundo rounded-xl p-4 mt-6 space-y-2 text-left text-sm">
          <p className="flex justify-between"><span className="text-gray-500">Código</span><strong>#{reserva.codigo}</strong></p>
          <p className="flex justify-between"><span className="text-gray-500">Pet</span><strong>{emojiPet(reserva.pet)} {reserva.pet.nome}</strong></p>
          <p className="flex justify-between gap-4"><span className="text-gray-500">Período</span><strong className="text-right">{formatarPeriodo(reserva.checkin, reserva.checkout)} · {formatarNoites(reserva.noites)}</strong></p>
          <p className="flex justify-between"><span className="text-gray-500">Forma de pagamento</span><strong>{PAGAMENTOS[reserva.pagamento]}</strong></p>
          <p className="flex justify-between border-t border-gray-200 pt-2 text-base"><span>Total pago</span><strong className="text-primaria">{formatarMoeda(reserva.total)}</strong></p>
        </div>

        <div className="grid gap-3 mt-6 sm:grid-cols-2">
          <Link to="/reservas" className="botao-primario text-center">Ver minhas reservas</Link>
          <Link to="/busca" className="botao-secundario text-center">Voltar para a busca</Link>
        </div>
      </div>
    </main>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import { useAviso } from '../contextos/AvisoContext'
import { useRequisicao } from '../hooks/useRequisicao'
import { api } from '../servicos/api'
import { carregarReservasDoUsuario } from '../servicos/consultas'
import Modal, { ModalConfirmacao } from '../componentes/Modal'
import { SeletorEstrelas } from '../componentes/Estrelas'
import { Alerta, Carregando, MensagemErro, Vazio } from '../componentes/Estados'
import { ROTULOS_STATUS, emojiPet, formatarMoeda, statusReserva } from '../utils/formatar'
import { formatarNoites, formatarPeriodo, hoje } from '../utils/datas'

const ABAS = {
  todas: { rotulo: 'Todas', filtro: () => true },
  proximas: { rotulo: 'Próximas', filtro: (status) => status === 'confirmada' || status === 'andamento' },
  anteriores: { rotulo: 'Anteriores', filtro: (status) => status === 'concluida' || status === 'cancelada' },
}

const ORDEM_STATUS = { andamento: 0, confirmada: 1, concluida: 2, cancelada: 3 }

function ModalAvaliacao({ reserva, usuario, aoFechar, aoConcluir }) {
  const [nota, setNota] = useState(0)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (evento) => {
    evento.preventDefault()
    if (!nota) return setErro('Escolha uma nota de 1 a 5 estrelas.')
    if (texto.trim().length < 10) return setErro('Conte um pouco mais sobre a experiência (mínimo 10 caracteres).')
    setEnviando(true)
    try {
      await api.post('/avaliacoes', {
        hospedagemId: reserva.hospedagemId,
        usuarioId: usuario.id,
        autor: usuario.nome,
        pet: reserva.pet.nome,
        data: hoje(),
        nota,
        texto: texto.trim(),
      })
      // Marca a reserva para o botão Avaliar não aparecer de novo
      await api.patch(`/reservas/${reserva.id}`, { avaliada: true })
      aoConcluir()
    } catch (falha) {
      setErro(falha.message)
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Avaliar ${reserva.hospedagem.nome}`} aoFechar={aoFechar}>
      <form onSubmit={enviar} className="space-y-4">
        <p className="text-gray-600">Como foi a hospedagem de {reserva.pet.nome}?</p>
        <SeletorEstrelas valor={nota} aoMudar={(n) => { setNota(n); setErro('') }} />
        <div>
          <label htmlFor="texto-avaliacao" className="rotulo">Comentário</label>
          <textarea id="texto-avaliacao" rows="4" maxLength={400} value={texto} onChange={(e) => { setTexto(e.target.value); setErro('') }} placeholder="O que você achou do cuidado com seu pet?" className="campo resize-none" />
        </div>
        <Alerta>{erro}</Alerta>
        <button type="submit" disabled={enviando} className="botao-primario w-full">
          {enviando ? 'Enviando...' : 'Publicar avaliação'}
        </button>
      </form>
    </Modal>
  )
}

export default function Reservas() {
  const { usuario } = useAuth()
  const avisar = useAviso()
  const [aba, setAba] = useState('todas')
  const [cancelando, setCancelando] = useState(null)
  const [processando, setProcessando] = useState(false)
  const [avaliando, setAvaliando] = useState(null)
  const { dados, carregando, erro, recarregar } = useRequisicao(`reservas-${usuario.id}`, (sinal) => carregarReservasDoUsuario(usuario.id, sinal))

  if (erro) return <MensagemErro erro={erro} aoTentarDeNovo={recarregar} />
  if (carregando) return <Carregando texto="Buscando suas reservas..." />

  const reservas = dados
    // "Em andamento" e "concluída" são calculados pela data de hoje, não ficam salvos no banco
    .map((reserva) => ({ ...reserva, situacao: statusReserva(reserva) }))
    // Ordena por status; no empate a diferença é 0 (falsy) e o || desempata pela data
    .sort((a, b) => ORDEM_STATUS[a.situacao] - ORDEM_STATUS[b.situacao] || (a.situacao === 'confirmada' ? a.checkin.localeCompare(b.checkin) : b.checkin.localeCompare(a.checkin)))
  const visiveis = reservas.filter((reserva) => ABAS[aba].filtro(reserva.situacao))

  const cancelar = async () => {
    setProcessando(true)
    try {
      await api.patch(`/reservas/${cancelando.id}`, { status: 'cancelada', canceladaEm: new Date().toISOString() })
      avisar(`Reserva na ${cancelando.hospedagem.nome} cancelada. O reembolso será feito em até 5 dias úteis.`)
      setCancelando(null)
      recarregar()
    } catch (falha) {
      avisar(falha.message, 'erro')
    } finally {
      setProcessando(false)
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-6">
      <h1 className="text-2xl md:text-3xl font-extrabold">Minhas reservas</h1>

      <div className="flex gap-2 mt-4 mb-6 overflow-x-auto pb-1" role="tablist">
        {Object.entries(ABAS).map(([chave, { rotulo, filtro }]) => (
          <button key={chave} role="tab" aria-selected={aba === chave} onClick={() => setAba(chave)} className={`chip ${aba === chave ? 'chip-ativo' : 'chip-inativo'}`}>
            {rotulo} ({reservas.filter((r) => filtro(r.situacao)).length})
          </button>
        ))}
      </div>

      {visiveis.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {visiveis.map((reserva) => {
            const status = ROTULOS_STATUS[reserva.situacao]
            const cancelada = reserva.situacao === 'cancelada'
            return (
              <article key={reserva.id} className={`cartao p-4 ${cancelada ? 'opacity-75' : ''}`}>
                <div className="flex gap-4">
                  <div className={`w-20 h-20 shrink-0 rounded-xl ${reserva.hospedagem.cor} flex items-center justify-center text-4xl`}>{reserva.hospedagem.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-extrabold text-lg">{reserva.hospedagem.nome}</h2>
                      <span className={`text-xs font-bold px-3 py-1 rounded-full ${status.classe}`}>{status.texto}</span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {emojiPet(reserva.pet)} {reserva.pet.nome} · {formatarPeriodo(reserva.checkin, reserva.checkout)} · {formatarNoites(reserva.noites)}
                    </p>
                    <p className="font-extrabold mt-1">
                      <span className={cancelada ? 'text-gray-400 line-through' : reserva.situacao === 'concluida' ? 'text-gray-600' : 'text-primaria'}>{formatarMoeda(reserva.total)}</span>{' '}
                      <span className="text-xs font-semibold text-gray-400">#{reserva.codigo}</span>
                    </p>
                  </div>
                </div>
                {reserva.observacoes && <p className="text-sm text-gray-500 mt-3 bg-fundo rounded-xl px-3 py-2">📝 {reserva.observacoes}</p>}
                <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                  <Link to={`/hospedagens/${reserva.hospedagemId}`} className="flex-1 text-center py-2 rounded-xl border border-gray-300 font-semibold text-sm hover:bg-fundo">
                    Ver hospedagem
                  </Link>
                  {reserva.situacao === 'confirmada' && (
                    <button onClick={() => setCancelando(reserva)} className="flex-1 py-2 rounded-xl border border-perigo text-perigo font-semibold text-sm hover:bg-red-50 cursor-pointer">
                      Cancelar
                    </button>
                  )}
                  {reserva.situacao === 'concluida' && !reserva.avaliada && (
                    <button onClick={() => setAvaliando(reserva)} className="flex-1 py-2 rounded-xl bg-secundaria text-white font-semibold text-sm hover:opacity-90 cursor-pointer">
                      ★ Avaliar
                    </button>
                  )}
                  {reserva.situacao === 'concluida' && reserva.avaliada && (
                    <Link to={`/hospedagens/${reserva.hospedagemId}`} className="flex-1 text-center py-2 rounded-xl bg-primaria text-white font-semibold text-sm">
                      Reservar de novo
                    </Link>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <Vazio emoji="📅" titulo="Nenhuma reserva por aqui" texto={aba === 'todas' ? 'Que tal encontrar um lar temporário para seu pet?' : 'Não há reservas nesta categoria.'}>
          <Link to="/busca" className="botao-primario inline-block mt-4">Buscar hospedagem</Link>
        </Vazio>
      )}

      {cancelando && (
        <ModalConfirmacao
          titulo="Cancelar reserva?"
          texto={`A reserva de ${cancelando.pet.nome} na ${cancelando.hospedagem.nome} (${formatarPeriodo(cancelando.checkin, cancelando.checkout)}) será cancelada e o valor de ${formatarMoeda(cancelando.total)} reembolsado.`}
          rotuloConfirmar="Sim, cancelar"
          perigoso
          processando={processando}
          aoConfirmar={cancelar}
          aoFechar={() => setCancelando(null)}
        />
      )}

      {avaliando && (
        <ModalAvaliacao
          reserva={avaliando}
          usuario={usuario}
          aoFechar={() => setAvaliando(null)}
          aoConcluir={() => {
            setAvaliando(null)
            avisar('Obrigado! Sua avaliação foi publicada.')
            recarregar()
          }}
        />
      )}
    </main>
  )
}

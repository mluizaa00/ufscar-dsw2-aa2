import { api, ErroApi } from './api'

// Junta no cliente as avaliações por hospedagem: uma requisição para todas em vez de uma por hospedagem
const agruparPor = (lista, campo) =>
  lista.reduce((grupos, item) => ({ ...grupos, [item[campo]]: [...(grupos[item[campo]] ?? []), item] }), {})

// Objeto id -> item para achar cada hospedagem/pet direto pela chave ao montar as reservas
const indexarPorId = (lista) => Object.fromEntries(lista.map((item) => [item.id, item]))

export const carregarHospedagens = async (sinal) => {
  // Promise.all dispara as requisições em paralelo e falha inteira se uma delas falhar
  const [hospedagens, avaliacoes] = await Promise.all([api.get('/hospedagens', sinal), api.get('/avaliacoes', sinal)])
  const porHospedagem = agruparPor(avaliacoes, 'hospedagemId')
  return hospedagens.map((h) => ({ ...h, avaliacoes: porHospedagem[h.id] ?? [] }))
}

export const carregarHospedagem = async (id, sinal) => {
  const [hospedagem, avaliacoes] = await Promise.all([
    api.get(`/hospedagens/${id}`, sinal),
    api.get(`/avaliacoes?hospedagemId=${id}`, sinal),
  ])
  return { ...hospedagem, avaliacoes }
}

export const carregarReservasDoUsuario = async (usuarioId, sinal, filtroExtra = '') => {
  const [reservas, hospedagens, pets] = await Promise.all([
    api.get(`/reservas?usuarioId=${usuarioId}${filtroExtra}`, sinal),
    api.get('/hospedagens', sinal),
    api.get(`/pets?usuarioId=${usuarioId}`, sinal),
  ])
  const hospedagensPorId = indexarPorId(hospedagens)
  const petsPorId = indexarPorId(pets)
  return reservas.map((reserva) => ({
    ...reserva,
    hospedagem: hospedagensPorId[reserva.hospedagemId],
    // Pet com ativo=false ainda vem nessa busca; o fallback cobre um pet que nem existe mais
    pet: petsPorId[reserva.petId] ?? { nome: 'Pet removido', especie: 'cao', porte: 'medio' },
  }))
}

export const carregarReservaDoUsuario = async (usuarioId, reservaId, sinal) => {
  // Filtra também por usuarioId: trocar o id na URL não mostra a reserva de outra pessoa
  const [reserva] = await carregarReservasDoUsuario(usuarioId, sinal, `&id=${reservaId}`)
  if (!reserva) throw new ErroApi('Reserva não encontrada.', 404)
  return reserva
}

import { hoje } from './datas'

export const TAXA_PLATAFORMA = 12

export const formatarMoeda = (valor) =>
  `R$ ${Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export const formatarDistancia = (km) => `${km.toLocaleString('pt-BR', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`

export const descreverDistancia = ({ km, aproximada }) => `${aproximada ? '~' : ''}${formatarDistancia(km)}`

export const iniciais = (nome = '') =>
  nome
    .trim()
    .split(/\s+/)
    .filter((parte) => /^[A-ZÀ-Ú]/.test(parte))
    .filter((_, i, partes) => i === 0 || i === partes.length - 1)
    .map((parte) => parte[0].toUpperCase())
    .join('')

export const ESPECIES = { cao: 'Cão', gato: 'Gato' }
export const PORTES = { pequeno: 'Pequeno', medio: 'Médio', grande: 'Grande' }
export const PAGAMENTOS = { pix: 'Pix', cartao: 'Cartão de crédito' }

export const emojiPet = (pet) => (pet?.especie === 'gato' ? '🐱' : pet?.porte === 'grande' ? '🐕' : '🐶')

export const rotuloEspecie = (pet) => {
  if (pet.especie === 'gato') return pet.sexo === 'femea' ? 'Gata' : 'Gato'
  return pet.sexo === 'femea' ? 'Cadela' : 'Cão'
}

export const rotuloIdade = (idade) => (Number(idade) === 1 ? '1 ano' : `${idade} anos`)

export const resumirAvaliacoes = (avaliacoes = []) => {
  const total = avaliacoes.length
  const media = total ? avaliacoes.reduce((soma, a) => soma + a.nota, 0) / total : 0
  return { total, media: media.toFixed(1) }
}

// Status calculado a partir das datas; referencia tem valor padrão para os testes poderem fixar o "hoje"
export const statusReserva = (reserva, referencia = hoje()) => {
  if (reserva.status === 'cancelada') return 'cancelada'
  if (reserva.checkout <= referencia) return 'concluida'
  if (reserva.checkin <= referencia) return 'andamento'
  return 'confirmada'
}

export const ROTULOS_STATUS = {
  confirmada: { texto: 'Confirmada', classe: 'bg-primaria-clara text-primaria' },
  andamento: { texto: 'Em andamento', classe: 'bg-secundaria-clara text-orange-700' },
  concluida: { texto: 'Concluída', classe: 'bg-gray-100 text-gray-600' },
  cancelada: { texto: 'Cancelada', classe: 'bg-red-50 text-perigo' },
}

export const petCompativel = (hospedagem, pet) =>
  hospedagem.aceita.includes(pet.especie) && hospedagem.portes.includes(pet.porte)

// Baseado no timestamp: simples, mas não garante unicidade com várias reservas no mesmo milissegundo
export const gerarCodigoReserva = () => `HSP-${Date.now().toString().slice(-6)}`

export const formatarTelefone = (valor) => {
  const digitos = valor.replace(/\D/g, '').slice(0, 11)
  if (digitos.length <= 2) return digitos.length ? `(${digitos}` : ''
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
  if (digitos.length <= 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
}

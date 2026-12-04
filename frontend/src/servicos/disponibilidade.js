import { noitesEntre } from '../utils/datas'

export const diasOcupados = (hospedagem, reservas) => {
  // Set porque a pergunta é sempre "essa noite está ocupada?" e o has() responde direto
  const ocupados = new Set(hospedagem.indisponiveis)
  reservas
    .filter((reserva) => reserva.hospedagemId === hospedagem.id && reserva.status !== 'cancelada')
    .forEach((reserva) => noitesEntre(reserva.checkin, reserva.checkout).forEach((noite) => ocupados.add(noite)))
  return ocupados
}

// Compara noites, não dias: uma reserva pode começar no mesmo dia em que outra termina
export const periodoDisponivel = (ocupados, checkin, checkout) =>
  !noitesEntre(checkin, checkout).some((noite) => ocupados.has(noite))

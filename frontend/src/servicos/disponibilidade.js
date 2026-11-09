import { noitesEntre } from '../utils/datas'

export const diasOcupados = (hospedagem, reservas) => {
  const ocupados = new Set(hospedagem.indisponiveis)
  reservas
    .filter((reserva) => reserva.hospedagemId === hospedagem.id && reserva.status !== 'cancelada')
    .forEach((reserva) => noitesEntre(reserva.checkin, reserva.checkout).forEach((noite) => ocupados.add(noite)))
  return ocupados
}

export const periodoDisponivel = (ocupados, checkin, checkout) =>
  !noitesEntre(checkin, checkout).some((noite) => ocupados.has(noite))

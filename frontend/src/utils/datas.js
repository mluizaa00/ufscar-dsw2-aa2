const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const MESES_EXTENSO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

const doisDigitos = (n) => String(n).padStart(2, '0')

// Não usa toISOString porque ela converte para UTC e pode mudar o dia; getMonth vai de 0 a 11
export const paraIso = (data) => `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`

// new Date(ano, mes, dia) é horário local; new Date("2026-12-04") seria UTC e viraria o dia anterior no Brasil
export const deIso = (iso) => {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

export const hoje = () => paraIso(new Date())

export const somarDias = (iso, dias) => {
  const data = deIso(iso)
  data.setDate(data.getDate() + dias)
  return paraIso(data)
}

export const dataValida = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso ?? '') && !Number.isNaN(deIso(iso).getTime())

export const contarNoites = (checkin, checkout) => {
  if (!dataValida(checkin) || !dataValida(checkout)) return 0
  // Subtrair Dates dá milissegundos; o Math.round absorve a hora a mais ou a menos de dias com horário de verão
  return Math.round((deIso(checkout) - deIso(checkin)) / 86400000)
}

export const noitesEntre = (checkin, checkout) =>
  Array.from({ length: Math.max(contarNoites(checkin, checkout), 0) }, (_, i) => somarDias(checkin, i))

// Dois intervalos se sobrepõem quando cada um começa antes do outro terminar
export const periodosSobrepoem = (inicioA, fimA, inicioB, fimB) => inicioA < fimB && inicioB < fimA

export const formatarPeriodo = (checkin, checkout) => {
  const inicio = deIso(checkin)
  const fim = deIso(checkout)
  const mesmoMes = inicio.getMonth() === fim.getMonth() && inicio.getFullYear() === fim.getFullYear()
  return mesmoMes
    ? `${inicio.getDate()} a ${fim.getDate()} ${MESES[fim.getMonth()]} ${fim.getFullYear()}`
    : `${inicio.getDate()} ${MESES[inicio.getMonth()]} a ${fim.getDate()} ${MESES[fim.getMonth()]} ${fim.getFullYear()}`
}

export const formatarMesAno = (iso) => {
  const data = deIso(iso.slice(0, 10))
  const mes = MESES_EXTENSO[data.getMonth()]
  return `${mes[0].toUpperCase()}${mes.slice(1)} de ${data.getFullYear()}`
}

export const formatarNoites = (noites) => `${noites} ${noites === 1 ? 'noite' : 'noites'}`

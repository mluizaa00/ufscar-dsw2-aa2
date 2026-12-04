const RAIO_TERRA_KM = 6371

export const FALHAS = {
  semSuporte: 'sem-suporte',
  negada: 'negada',
  indisponivel: 'indisponivel',
  tempoEsgotado: 'tempo-esgotado',
}

// Códigos do GeolocationPositionError
const FALHA_POR_CODIGO = { 1: FALHAS.negada, 2: FALHAS.indisponivel, 3: FALHAS.tempoEsgotado }

export class ErroLocalizacao extends Error {
  constructor(motivo) {
    super(`Localização: ${motivo}`)
    this.name = 'ErroLocalizacao'
    this.motivo = motivo
  }
}

// Recebe a geolocalização por parâmetro para os testes injetarem um objeto falso; globalThis e ?. evitam erro no Node
export function obterPosicao({ tempoLimite = 10000, idadeMaxima = 5 * 60 * 1000, geolocalizacao = globalThis.navigator?.geolocation } = {}) {
  // Envolve a API de callbacks do navegador numa Promise para poder usar .then/await
  return new Promise((resolver, rejeitar) => {
    if (!geolocalizacao) {
      rejeitar(new ErroLocalizacao(FALHAS.semSuporte))
      return
    }

    // O timeout da API só começa a contar depois que o usuário responde ao pedido de permissão.
    const cronometro = setTimeout(() => rejeitar(new ErroLocalizacao(FALHAS.tempoEsgotado)), tempoLimite + 1000)

    geolocalizacao.getCurrentPosition(
      ({ coords, timestamp }) => {
        clearTimeout(cronometro)
        resolver({ latitude: coords.latitude, longitude: coords.longitude, obtidaEm: timestamp })
      },
      (erro) => {
        clearTimeout(cronometro)
        rejeitar(new ErroLocalizacao(FALHA_POR_CODIGO[erro.code] ?? FALHAS.indisponivel))
      },
      // maximumAge aceita uma posição em cache de até 5 min em vez de consultar o GPS de novo
      { timeout: tempoLimite, maximumAge: idadeMaxima },
    )
  })
}

const radianos = (graus) => (graus * Math.PI) / 180

// Fórmula de Haversine: distância em linha reta sobre a superfície da Terra
export function distanciaKm(origem, destino) {
  const dLat = radianos(destino.latitude - origem.latitude)
  const dLon = radianos(destino.longitude - origem.longitude)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radianos(origem.latitude)) * Math.cos(radianos(destino.latitude)) * Math.sin(dLon / 2) ** 2
  return 2 * RAIO_TERRA_KM * Math.asin(Math.sqrt(a))
}

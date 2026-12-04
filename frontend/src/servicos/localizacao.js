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

const consultarPermissao = async (permissoes) => {
  try {
    return await permissoes.query({ name: 'geolocation' })
  } catch {
    return null
  }
}

// Recebe a geolocalização e as permissões por parâmetro para os testes injetarem objetos falsos; globalThis e ?. evitam erro no Node
export function obterPosicao({
  tempoLimite = 10000,
  tempoPermissao = 60000,
  idadeMaxima = 5 * 60 * 1000,
  geolocalizacao = globalThis.navigator?.geolocation,
  permissoes = globalThis.navigator?.permissions,
} = {}) {
  // Envolve a API de callbacks do navegador numa Promise para poder usar .then/await
  return new Promise((resolver, rejeitar) => {
    if (!geolocalizacao) {
      rejeitar(new ErroLocalizacao(FALHAS.semSuporte))
      return
    }

    let cronometro
    let encerrado = false
    const armar = (ms) => {
      clearTimeout(cronometro)
      cronometro = setTimeout(() => rejeitar(new ErroLocalizacao(FALHAS.tempoEsgotado)), ms)
    }
    const encerrar = () => {
      encerrado = true
      clearTimeout(cronometro)
    }

    // Rede de segurança para navegador que nunca chama de volta; com o pedido de permissão aberto ela espera mais
    armar(tempoLimite + 1000)
    // O timeout da API só começa a contar depois que o usuário responde ao pedido de permissão, e o cronômetro faz o mesmo
    consultarPermissao(permissoes).then((status) => {
      if (encerrado || status?.state !== 'prompt') return
      armar(tempoPermissao)
      status.addEventListener('change', () => !encerrado && armar(tempoLimite + 1000), { once: true })
    })

    geolocalizacao.getCurrentPosition(
      ({ coords, timestamp }) => {
        encerrar()
        resolver({ latitude: coords.latitude, longitude: coords.longitude, obtidaEm: timestamp })
      },
      (erro) => {
        encerrar()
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

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import { distanciaKm, FALHAS, obterPosicao } from '../servicos/localizacao'

const CHAVE_POSICAO = 'hospetagem:posicao'
const VALIDADE_POSICAO_MS = 30 * 60 * 1000
const SEM_POSICAO = { status: 'ociosa', posicao: null }
const LocalizacaoContext = createContext(null)

const lerPosicaoSalva = () => {
  try {
    const posicao = JSON.parse(localStorage.getItem(CHAVE_POSICAO))
    return posicao && Date.now() - posicao.obtidaEm < VALIDADE_POSICAO_MS ? posicao : null
  } catch {
    return null
  }
}

const salvarPosicao = (posicao) => {
  try {
    if (posicao) localStorage.setItem(CHAVE_POSICAO, JSON.stringify(posicao))
    else localStorage.removeItem(CHAVE_POSICAO)
  } catch {
    return
  }
}

const estadoInicial = () => {
  const posicao = lerPosicaoSalva()
  return posicao ? { status: 'ativa', posicao } : SEM_POSICAO
}

const temCoordenadas = (lugar) => Number.isFinite(lugar.latitude) && Number.isFinite(lugar.longitude)

export function LocalizacaoProvider({ children }) {
  const logado = Boolean(useAuth().usuario)
  const [{ status, posicao }, setEstado] = useState(estadoInicial)
  const ultimoPedido = useRef(0)

  const localizar = useCallback(() => {
    const pedido = ++ultimoPedido.current
    setEstado((atual) => ({ ...atual, status: 'buscando' }))
    obterPosicao()
      .then((nova) => {
        if (pedido !== ultimoPedido.current) return
        salvarPosicao(nova)
        setEstado({ status: 'ativa', posicao: nova })
      })
      .catch((erro) => {
        if (pedido !== ultimoPedido.current) return
        salvarPosicao(null)
        setEstado({ status: erro.motivo ?? FALHAS.indisponivel, posicao: null })
      })
  }, [])

  useEffect(() => {
    if (logado) {
      if (!lerPosicaoSalva()) localizar()
      return
    }
    ultimoPedido.current++
    salvarPosicao(null)
    setEstado(SEM_POSICAO)
  }, [logado, localizar])

  const distanciaAte = useCallback(
    (hospedagem) =>
      posicao && temCoordenadas(hospedagem)
        ? { km: distanciaKm(posicao, hospedagem), aproximada: false }
        : { km: hospedagem.distanciaKm, aproximada: true },
    [posicao],
  )

  const valor = useMemo(() => ({ status, distanciaAte, localizar }), [status, distanciaAte, localizar])

  return <LocalizacaoContext.Provider value={valor}>{children}</LocalizacaoContext.Provider>
}

export const useLocalizacao = () => useContext(LocalizacaoContext)

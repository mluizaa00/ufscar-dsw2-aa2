import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../servicos/api'

export function useRequisicao(chave, carregador) {
  const [estado, setEstado] = useState({ dados: null, carregando: Boolean(chave), erro: null })
  const [versao, setVersao] = useState(0)
  const carregadorAtual = useRef(carregador)

  useEffect(() => {
    carregadorAtual.current = carregador
  })

  useEffect(() => {
    if (!chave) return
    const controlador = new AbortController()
    const carregar = carregadorAtual.current ?? ((sinal) => api.get(chave, sinal))
    setEstado((anterior) => ({ ...anterior, carregando: true, erro: null }))
    carregar(controlador.signal)
      .then((dados) => setEstado({ dados, carregando: false, erro: null }))
      .catch((erro) => {
        if (erro.name !== 'AbortError') setEstado({ dados: null, carregando: false, erro })
      })
    return () => controlador.abort()
  }, [chave, versao])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])

  return { ...estado, recarregar }
}

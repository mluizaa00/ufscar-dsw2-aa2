import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../servicos/api'

export function useRequisicao(chave, carregador) {
  const [estado, setEstado] = useState({ dados: null, carregando: Boolean(chave), erro: null })
  const [versao, setVersao] = useState(0)
  // Guarda o carregador numa ref para não colocá-lo nas dependências: as páginas passam uma arrow function nova a cada render
  const carregadorAtual = useRef(carregador)

  // Efeito sem array de dependências roda depois de todo render e mantém a ref com o carregador mais recente
  useEffect(() => {
    carregadorAtual.current = carregador
  })

  useEffect(() => {
    if (!chave) return
    // AbortController cancela o fetch se a chave mudar ou o componente desmontar antes da resposta
    const controlador = new AbortController()
    const carregar = carregadorAtual.current ?? ((sinal) => api.get(chave, sinal))
    setEstado((anterior) => ({ ...anterior, carregando: true, erro: null }))
    carregar(controlador.signal)
      .then((dados) => setEstado({ dados, carregando: false, erro: null }))
      .catch((erro) => {
        // Cancelamento proposital não é erro para mostrar (no StrictMode o primeiro fetch é sempre cancelado assim)
        if (erro.name !== 'AbortError') setEstado({ dados: null, carregando: false, erro })
      })
    return () => controlador.abort()
  // Só busca de novo quando a chave (URL ou id) ou a versão mudam
  }, [chave, versao])

  // Recarregar só incrementa versao, que está nas dependências e força o efeito a rodar de novo
  const recarregar = useCallback(() => setVersao((v) => v + 1), [])

  return { ...estado, recarregar }
}

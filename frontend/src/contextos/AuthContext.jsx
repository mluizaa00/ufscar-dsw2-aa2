import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, ErroApi } from '../servicos/api'

const CHAVE_SESSAO = 'hospetagem:usuario'
const AuthContext = createContext(null)

const semSenha = ({ senha: _senha, ...usuario }) => usuario

const lerSessao = () => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_SESSAO))
  } catch {
    return null
  }
}

const salvarSessao = (usuario) => {
  try {
    if (usuario) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(usuario))
    else localStorage.removeItem(CHAVE_SESSAO)
  } catch {
    return
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(lerSessao)

  const atualizarSessao = useCallback((novo) => {
    const limpo = novo ? semSenha(novo) : null
    salvarSessao(limpo)
    setUsuario(limpo)
  }, [])

  useEffect(() => {
    const salvo = lerSessao()
    if (!salvo) return
    api
      .get(`/usuarios/${salvo.id}`)
      .then(atualizarSessao)
      .catch((erro) => {
        if (erro.status === 404) atualizarSessao(null)
      })
  }, [atualizarSessao])

  const entrar = useCallback(
    async (email, senha) => {
      const encontrados = await api.get(`/usuarios?email=${encodeURIComponent(email.trim().toLowerCase())}`)
      const encontrado = encontrados.find((u) => u.senha === senha)
      if (!encontrado) throw new ErroApi('E-mail ou senha incorretos.', 401)
      atualizarSessao(encontrado)
      return encontrado
    },
    [atualizarSessao],
  )

  const cadastrar = useCallback(
    async (dados) => {
      const email = dados.email.trim().toLowerCase()
      const existentes = await api.get(`/usuarios?email=${encodeURIComponent(email)}`)
      if (existentes.length) throw new ErroApi('Já existe uma conta com este e-mail.', 409)
      const criado = await api.post('/usuarios', { ...dados, email, criadoEm: new Date().toISOString().slice(0, 10) })
      atualizarSessao(criado)
      return criado
    },
    [atualizarSessao],
  )

  const atualizarPerfil = useCallback(
    async (alteracoes) => {
      const atualizado = await api.patch(`/usuarios/${usuario.id}`, alteracoes)
      atualizarSessao(atualizado)
      return atualizado
    },
    [usuario, atualizarSessao],
  )

  const sair = useCallback(() => atualizarSessao(null), [atualizarSessao])

  const valor = useMemo(
    () => ({ usuario, entrar, cadastrar, atualizarPerfil, sair }),
    [usuario, entrar, cadastrar, atualizarPerfil, sair],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

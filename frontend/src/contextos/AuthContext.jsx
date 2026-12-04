import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, ErroApi } from '../servicos/api'
import { hoje } from '../utils/datas'

const CHAVE_SESSAO = 'hospetagem:usuario'
// null é o valor que recebe quem usar o contexto fora de um Provider
const AuthContext = createContext(null)

// Desestrutura tirando a senha e devolve o resto, para a senha não ir para o localStorage
const semSenha = ({ senha: _senha, ...usuario }) => usuario

// localStorage pode lançar erro (modo privado, cota cheia, JSON inválido), então falha vira "sem sessão"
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
  // Passa a função e não lerSessao(): inicialização preguiçosa, o localStorage só é lido no primeiro render
  const [usuario, setUsuario] = useState(lerSessao)
  const [saiu, setSaiu] = useState(false)

  // useCallback mantém a mesma referência entre renders, então pode ser dependência de efeito sem dispará-lo à toa
  const atualizarSessao = useCallback((novo) => {
    const limpo = novo ? semSenha(novo) : null
    salvarSessao(limpo)
    setUsuario(limpo)
    setSaiu(false)
  }, [])

  // Ao abrir o app revalida o usuário salvo no servidor; em dev o StrictMode faz essa requisição aparecer duas vezes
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
      // json-server não tem autenticação: filtra por e-mail na API e compara a senha no cliente (só serve para protótipo)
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
      // encodeURIComponent escapa caracteres como + e @ para não quebrarem a query string
      const existentes = await api.get(`/usuarios?email=${encodeURIComponent(email)}`)
      if (existentes.length) throw new ErroApi('Já existe uma conta com este e-mail.', 409)
      const criado = await api.post('/usuarios', { ...dados, email, criadoEm: hoje() })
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

  // saiu diferencia o logout da sessão que caiu sozinha, para a RotaProtegida não guardar a página atual como destino
  const sair = useCallback(() => {
    atualizarSessao(null)
    setSaiu(true)
  }, [atualizarSessao])

  // useMemo evita um objeto novo a cada render, que re-renderizaria todos os consumidores do contexto
  const valor = useMemo(
    () => ({ usuario, saiu, entrar, cadastrar, atualizarPerfil, sair }),
    [usuario, saiu, entrar, cadastrar, atualizarPerfil, sair],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

// Hook customizado: o componente chama useAuth() em vez de importar useContext e AuthContext
export const useAuth = () => useContext(AuthContext)

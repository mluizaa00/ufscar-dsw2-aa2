export const URL_API = import.meta.env.VITE_API_URL ?? 'http://localhost:3876'

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem)
    this.status = status
  }
}

async function requisicao(caminho, { metodo = 'GET', corpo, sinal } = {}) {
  let resposta
  try {
    resposta = await fetch(`${URL_API}${caminho}`, {
      method: metodo,
      headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: sinal,
    })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new ErroApi('Não foi possível conectar ao servidor. Verifique sua conexão ou se a API está rodando.', 0)
  }

  if (resposta.status === 404) throw new ErroApi('Registro não encontrado.', 404)
  if (!resposta.ok) throw new ErroApi(`O servidor respondeu com erro (${resposta.status}).`, resposta.status)

  return resposta.status === 204 ? null : resposta.json()
}

export const api = {
  get: (caminho, sinal) => requisicao(caminho, { sinal }),
  post: (caminho, corpo) => requisicao(caminho, { metodo: 'POST', corpo }),
  patch: (caminho, corpo) => requisicao(caminho, { metodo: 'PATCH', corpo }),
  remover: (caminho) => requisicao(caminho, { metodo: 'DELETE' }),
}

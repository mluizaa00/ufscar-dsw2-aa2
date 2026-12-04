// node:test é o runner de testes nativo do Node, sem precisar de Jest ou Vitest
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { distanciaKm, FALHAS, obterPosicao } from './localizacao.js'

const SAO_CARLOS = { latitude: -22.0175, longitude: -47.8909 }
const SAO_PAULO = { latitude: -23.5505, longitude: -46.6333 }

test('distanciaKm', () => {
  assert.equal(distanciaKm(SAO_CARLOS, SAO_CARLOS), 0)
  assert.equal(distanciaKm({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 }).toFixed(2), '111.19')
  assert.equal(distanciaKm(SAO_CARLOS, SAO_PAULO), distanciaKm(SAO_PAULO, SAO_CARLOS))
})

test('obterPosicao devolve as coordenadas', async () => {
  const geolocalizacao = { getCurrentPosition: (ok) => ok({ coords: { latitude: -22, longitude: -47 }, timestamp: 1 }) }
  assert.deepEqual(await obterPosicao({ geolocalizacao }), { latitude: -22, longitude: -47, obtidaEm: 1 })
})

test('obterPosicao sem suporte no navegador', async () => {
  await assert.rejects(obterPosicao({ geolocalizacao: null }), { motivo: FALHAS.semSuporte })
})

test('obterPosicao traduz os erros do navegador', async () => {
  const casos = { 1: FALHAS.negada, 2: FALHAS.indisponivel, 3: FALHAS.tempoEsgotado }
  for (const [code, motivo] of Object.entries(casos)) {
    const geolocalizacao = { getCurrentPosition: (_ok, falha) => falha({ code: Number(code) }) }
    await assert.rejects(obterPosicao({ geolocalizacao }), { motivo })
  }
})

test('obterPosicao desiste se o navegador nunca responde', async () => {
  const geolocalizacao = { getCurrentPosition: () => {} }
  await assert.rejects(obterPosicao({ geolocalizacao, tempoLimite: 10 }), { motivo: FALHAS.tempoEsgotado })
})

const permissaoPendente = () => {
  const ouvintes = []
  return {
    state: 'prompt',
    addEventListener: (_tipo, ouvinte) => ouvintes.push(ouvinte),
    responder() {
      this.state = 'granted'
      ouvintes.forEach((ouvinte) => ouvinte())
    },
  }
}

test('obterPosicao espera o usuário responder ao pedido de permissão', async () => {
  const status = permissaoPendente()
  const permissoes = { query: async () => status }
  const geolocalizacao = {
    getCurrentPosition: (ok) => setTimeout(() => ok({ coords: { latitude: -22, longitude: -47 }, timestamp: 1 }), 1200),
  }
  assert.deepEqual(await obterPosicao({ geolocalizacao, permissoes, tempoLimite: 10, tempoPermissao: 5000 }), {
    latitude: -22,
    longitude: -47,
    obtidaEm: 1,
  })
})

test('obterPosicao volta ao tempo normal depois que o usuário responde', async () => {
  const status = permissaoPendente()
  const permissoes = { query: async () => status }
  const geolocalizacao = { getCurrentPosition: () => setTimeout(() => status.responder(), 20) }
  const inicio = Date.now()
  await assert.rejects(obterPosicao({ geolocalizacao, permissoes, tempoLimite: 10, tempoPermissao: 5000 }), { motivo: FALHAS.tempoEsgotado })
  assert.ok(Date.now() - inicio < 3000)
})

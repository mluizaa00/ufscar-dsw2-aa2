import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import { useLocalizacao } from '../contextos/LocalizacaoContext'
import { useRequisicao } from '../hooks/useRequisicao'
import CartaoHospedagem from '../componentes/CartaoHospedagem'
import StatusLocalizacao from '../componentes/StatusLocalizacao'
import { Carregando, MensagemErro, Vazio } from '../componentes/Estados'
import { diasOcupados, periodoDisponivel } from '../servicos/disponibilidade'
import { carregarHospedagens } from '../servicos/consultas'
import { validarPeriodo } from './Hospedagem'
import { PORTES, resumirAvaliacoes } from '../utils/formatar'
import { hoje, somarDias } from '../utils/datas'

const PRECO_PADRAO = 100
const RAIOS = [3, 5, 10, 20]
const ORDENACOES = {
  distancia: { rotulo: 'Mais perto', comparar: (a, b) => a.distancia.km - b.distancia.km },
  preco: { rotulo: 'Menor preço', comparar: (a, b) => a.preco - b.preco },
  nota: { rotulo: 'Melhor avaliadas', comparar: (a, b) => b.avaliacoesResumo.media - a.avaliacoesResumo.media },
}

// NFD separa a letra do acento e a regex remove os acentos, então "sao" encontra "São"
const normalizar = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const lista = (valor) => (valor ? valor.split(',') : [])

export default function Busca() {
  const { usuario } = useAuth()
  const { distanciaAte } = useLocalizacao()
  // Filtros vivem na URL: o link pode ser compartilhado e voltar/avançar do navegador restaura a busca
  const [params, setParams] = useSearchParams()
  const [painelAberto, setPainelAberto] = useState(false)
  // O texto digitado fica em estado local e só vai para a URL no submit, para não filtrar a cada tecla
  const [textoBusca, setTextoBusca] = useState(params.get('q') ?? '')
  const hospedagens = useRequisicao('hospedagens', carregarHospedagens)
  const reservas = useRequisicao('/reservas?status_ne=cancelada')

  const filtros = {
    q: params.get('q') ?? '',
    especies: lista(params.get('especies')),
    portes: lista(params.get('portes')),
    checkin: params.get('checkin') ?? '',
    checkout: params.get('checkout') ?? '',
    precoMax: Number(params.get('precoMax') ?? PRECO_PADRAO),
    // Number(null) dá 0 e o || transforma 0 em null, que significa sem filtro de raio
    raio: Number(params.get('raio')) || null,
    ordem: params.get('ordem') ?? 'distancia',
  }

  const atualizar = (alteracoes) => {
    const novos = new URLSearchParams(params)
    Object.entries(alteracoes).forEach(([chave, valor]) => {
      const vazio = valor === '' || valor == null || (Array.isArray(valor) && !valor.length)
      if (vazio) novos.delete(chave)
      else novos.set(chave, Array.isArray(valor) ? valor.join(',') : valor)
    })
    // replace: true evita criar uma entrada no histórico a cada filtro alterado
    setParams(novos, { replace: true })
  }

  const alternar = (chave, valor) => {
    const atuais = filtros[chave]
    atualizar({ [chave]: atuais.includes(valor) ? atuais.filter((v) => v !== valor) : [...atuais, valor] })
  }

  const temPeriodo = Boolean(filtros.checkin && filtros.checkout)
  // Mesma validação da Hospedagem e da Reserva; a disponibilidade é filtrada por hospedagem, então aqui nenhum dia conta como ocupado
  const erroPeriodo = temPeriodo ? validarPeriodo({ checkin: filtros.checkin, checkout: filtros.checkout, ocupados: new Set() }) : ''
  const periodoValido = temPeriodo && !erroPeriodo

  const termo = normalizar(filtros.q)
  // Derivado direto no render a partir dos dados e da URL: não precisa de useState/useEffect para ficar sincronizado
  const resultados = !hospedagens.dados || !reservas.dados
    ? []
    : hospedagens.dados
      .map((h) => ({ ...h, avaliacoesResumo: resumirAvaliacoes(h.avaliacoes), distancia: distanciaAte(h) }))
      .filter((h) => !termo || normalizar(`${h.nome} ${h.bairro} ${h.anfitriao}`).includes(termo))
      .filter((h) => !filtros.especies.length || filtros.especies.some((e) => h.aceita.includes(e)))
      .filter((h) => !filtros.portes.length || filtros.portes.some((p) => h.portes.includes(p)))
      .filter((h) => h.preco <= filtros.precoMax && (!filtros.raio || h.distancia.km <= filtros.raio))
      .filter((h) => !periodoValido || periodoDisponivel(diasOcupados(h, reservas.dados), filtros.checkin, filtros.checkout))
      // sort altera o array, mas aqui é uma cópia criada pelo map; ?. e ?? protegem contra ?ordem= inválido na URL
      .sort(ORDENACOES[filtros.ordem]?.comparar ?? ORDENACOES.distancia.comparar)

  const qtdFiltros =
    filtros.especies.length + filtros.portes.length + (periodoValido ? 1 : 0) + (filtros.precoMax < PRECO_PADRAO ? 1 : 0) + (filtros.raio ? 1 : 0)

  const buscar = (evento) => {
    // Impede o submit padrão do form, que recarregaria a página
    evento.preventDefault()
    atualizar({ q: textoBusca.trim() })
  }

  const limpar = () => {
    setTextoBusca('')
    setParams({}, { replace: true })
  }

  const buscaDatas = periodoValido ? `?checkin=${filtros.checkin}&checkout=${filtros.checkout}` : ''
  const erro = hospedagens.erro ?? reservas.erro

  // JSX guardado em variável e usado em dois lugares (painel do celular e aside do desktop); o <> agrupa sem criar elemento no DOM
  const painelFiltros = (
    <>
      <p className="rotulo">Tipo de pet</p>
      {[['cao', 'Cães'], ['gato', 'Gatos']].map(([valor, rotulo]) => (
        <label key={valor} className="flex items-center gap-2 mb-1">
          {/* Input controlado: checked vem da URL e o onChange muda a URL, que re-renderiza com o novo valor */}
          <input type="checkbox" checked={filtros.especies.includes(valor)} onChange={() => alternar('especies', valor)} className="accent-primaria" /> {rotulo}
        </label>
      ))}

      <p className="rotulo mt-4">Porte</p>
      {Object.entries(PORTES).map(([valor, rotulo]) => (
        <label key={valor} className="flex items-center gap-2 mb-1">
          <input type="checkbox" checked={filtros.portes.includes(valor)} onChange={() => alternar('portes', valor)} className="accent-primaria" /> {rotulo}
        </label>
      ))}

      <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 mt-4">
        <div>
          <label htmlFor="filtro-checkin" className="rotulo">Check-in</label>
          <input id="filtro-checkin" type="date" min={hoje()} value={filtros.checkin} onChange={(e) => atualizar({ checkin: e.target.value })} className="campo px-3" />
        </div>
        <div>
          <label htmlFor="filtro-checkout" className="rotulo">Check-out</label>
          <input id="filtro-checkout" type="date" min={filtros.checkin ? somarDias(filtros.checkin, 1) : hoje()} value={filtros.checkout} onChange={(e) => atualizar({ checkout: e.target.value })} className="campo px-3" />
        </div>
      </div>
      {erroPeriodo && <p className="text-sm text-perigo font-semibold mt-1">{erroPeriodo}</p>}

      <label htmlFor="filtro-preco" className="rotulo mt-4">Preço máximo: R$ {filtros.precoMax}/noite</label>
      <input id="filtro-preco" type="range" min="20" max={PRECO_PADRAO} step="5" value={filtros.precoMax} onChange={(e) => atualizar({ precoMax: Number(e.target.value) === PRECO_PADRAO ? '' : e.target.value })} className="w-full accent-primaria" />

      <label htmlFor="filtro-raio" className="rotulo mt-4">Distância</label>
      <select id="filtro-raio" value={filtros.raio ?? ''} onChange={(e) => atualizar({ raio: e.target.value })} className="campo">
        <option value="">Qualquer distância</option>
        {RAIOS.map((km) => (
          <option key={km} value={km}>Até {km} km</option>
        ))}
      </select>

      <button type="button" onClick={limpar} disabled={!qtdFiltros && !filtros.q} className="botao-secundario w-full mt-5 disabled:opacity-40 disabled:cursor-not-allowed">
        Limpar filtros
      </button>
    </>
  )

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-6">
      <section className="mb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 font-semibold">
          <p>
            📍 {usuario.cidade}
            {usuario.bairro ? ` · ${usuario.bairro}` : ''}
          </p>
          <StatusLocalizacao />
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold mt-1">Encontre um lar temporário para seu pet</h1>

        <form className="mt-4 flex gap-2" onSubmit={buscar} role="search">
          <input type="search" value={textoBusca} onChange={(e) => setTextoBusca(e.target.value)} placeholder="Buscar por bairro, nome ou anfitrião" aria-label="Buscar" className="campo" />
          <button type="submit" className="botao-primario whitespace-nowrap">
            🔍<span className="hidden sm:inline ml-2">Buscar</span>
          </button>
        </form>

        <div className="flex gap-2 mt-4 overflow-x-auto pb-1 lg:hidden">
          <button type="button" onClick={() => setPainelAberto(!painelAberto)} className={`chip ${painelAberto || qtdFiltros ? 'chip-ativo' : 'chip-inativo'}`}>
            {/* Ternário e não &&: com qtdFiltros = 0 o && renderizaria o número 0 na tela */}
            ⚙️ Filtros{qtdFiltros ? ` (${qtdFiltros})` : ''}
          </button>
          <button type="button" onClick={() => alternar('especies', 'cao')} className={`chip ${filtros.especies.includes('cao') ? 'chip-ativo' : 'chip-inativo'}`}>🐶 Cães</button>
          <button type="button" onClick={() => alternar('especies', 'gato')} className={`chip ${filtros.especies.includes('gato') ? 'chip-ativo' : 'chip-inativo'}`}>🐱 Gatos</button>
        </div>

        {painelAberto && <div className="cartao p-5 mt-4 lg:hidden">{painelFiltros}</div>}
      </section>

      <div className="lg:grid lg:grid-cols-[260px_1fr] lg:gap-8">
        <aside className="hidden lg:block cartao p-5 h-fit sticky top-24">
          <h2 className="font-extrabold text-lg mb-4">Filtros</h2>
          {painelFiltros}
        </aside>

        <section>
          {erro ? (
            <MensagemErro erro={erro} aoTentarDeNovo={() => { hospedagens.recarregar(); reservas.recarregar() }} />
          ) : hospedagens.carregando || reservas.carregando ? (
            <Carregando texto="Procurando hospedagens..." />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="text-sm text-gray-500">
                  <strong className="text-texto">
                    {resultados.length} {resultados.length === 1 ? 'hospedagem' : 'hospedagens'}
                  </strong>{' '}
                  {periodoValido ? 'disponíveis no período' : 'encontradas perto de você'}
                </p>
                <label className="text-sm flex items-center gap-2">
                  <span className="text-gray-500">Ordenar:</span>
                  <select value={filtros.ordem} onChange={(e) => atualizar({ ordem: e.target.value === 'distancia' ? '' : e.target.value })} className="bg-white border border-gray-300 rounded-lg px-2 py-1 font-semibold">
                    {Object.entries(ORDENACOES).map(([valor, { rotulo }]) => (
                      <option key={valor} value={valor}>{rotulo}</option>
                    ))}
                  </select>
                </label>
              </div>

              {resultados.length ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {resultados.map((h) => (
                    <CartaoHospedagem key={h.id} hospedagem={h} busca={buscaDatas} />
                  ))}
                </div>
              ) : (
                <Vazio emoji="🔎" titulo="Nenhuma hospedagem encontrada" texto="Tente mudar as datas ou remover alguns filtros.">
                  <button onClick={limpar} className="botao-secundario mt-4">Limpar filtros</button>
                </Vazio>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  )
}

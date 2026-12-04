import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import { useLocalizacao } from '../contextos/LocalizacaoContext'
import { useRequisicao } from '../hooks/useRequisicao'
import Calendario from '../componentes/Calendario'
import ResumoPreco from '../componentes/ResumoPreco'
import { Estrelas, NotaResumo } from '../componentes/Estrelas'
import { Alerta, Carregando, MensagemErro } from '../componentes/Estados'
import { diasOcupados, periodoDisponivel } from '../servicos/disponibilidade'
import { carregarHospedagem } from '../servicos/consultas'
import { descreverDistancia, emojiPet, formatarMoeda, iniciais, petCompativel, resumirAvaliacoes } from '../utils/formatar'
import { contarNoites, formatarMesAno, hoje, somarDias } from '../utils/datas'

const CORES_AVATAR = ['bg-primaria-clara text-primaria', 'bg-secundaria-clara text-secundaria', 'bg-sky-100 text-sky-700', 'bg-lime-100 text-lime-700']

// Exportada para a página de Reserva repetir a mesma validação antes de gravar
export const validarPeriodo = ({ checkin, checkout, ocupados }) => {
  if (!checkin || !checkout) return 'Escolha as datas de check-in e check-out.'
  if (checkin < hoje()) return 'O check-in não pode ser no passado.'
  if (contarNoites(checkin, checkout) <= 0) return 'O check-out deve ser depois do check-in.'
  if (!periodoDisponivel(ocupados, checkin, checkout)) return 'A hospedagem não está disponível em todo o período escolhido.'
  return ''
}

export default function Hospedagem() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const { distanciaAte } = useLocalizacao()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const [checkin, setCheckin] = useState(params.get('checkin') ?? '')
  const [checkout, setCheckout] = useState(params.get('checkout') ?? '')
  const [petId, setPetId] = useState('')
  const [erro, setErro] = useState('')
  const [todasAvaliacoes, setTodasAvaliacoes] = useState(false)

  // A chave inclui o id: ao abrir outra hospedagem a chave muda e o hook busca de novo
  const hospedagem = useRequisicao(`hospedagem-${id}`, (sinal) => carregarHospedagem(id, sinal))
  const reservas = useRequisicao(`/reservas?hospedagemId=${id}&status_ne=cancelada`)
  const pets = useRequisicao(`/pets?usuarioId=${usuario.id}&ativo=true`)

  // Os returns antecipados vêm depois de todos os hooks: hooks precisam ser chamados sempre na mesma ordem
  const falha = hospedagem.erro ?? reservas.erro ?? pets.erro
  if (falha) {
    return (
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6">
        <Link to="/busca" className="text-sm font-semibold text-primaria">← Voltar para a busca</Link>
        <MensagemErro erro={falha} aoTentarDeNovo={falha.status === 404 ? null : hospedagem.recarregar} />
      </main>
    )
  }
  if (hospedagem.carregando || reservas.carregando || pets.carregando) return <Carregando />

  const h = hospedagem.dados
  const ocupados = diasOcupados(h, reservas.dados)
  const resumo = resumirAvaliacoes(h.avaliacoes)
  // Copia antes de ordenar porque sort muda o array original, que é o estado guardado no hook
  const avaliacoes = [...h.avaliacoes].sort((a, b) => b.data.localeCompare(a.data))
  const noites = contarNoites(checkin, checkout)
  const petsCompativeis = pets.dados.filter((pet) => petCompativel(h, pet))
  // Derivado: sem escolha explícita, o pet selecionado é o primeiro compatível
  const petSelecionado = petId || String(petsCompativeis[0]?.id ?? '')

  const selecionarDatas = (inicio, fim) => {
    setCheckin(inicio)
    setCheckout(fim)
    setErro('')
  }

  const reservar = () => {
    const problema = validarPeriodo({ checkin, checkout, ocupados }) || (!petSelecionado ? 'Escolha qual pet vai se hospedar.' : '')
    if (problema) {
      setErro(problema)
      return
    }
    navegar(`/hospedagens/${h.id}/reservar?checkin=${checkin}&checkout=${checkout}&pet=${petSelecionado}`)
  }

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 pb-24 lg:pb-10">
      <Link to="/busca" className="text-sm font-semibold text-primaria">← Voltar para a busca</Link>

      <div className="grid grid-cols-4 grid-rows-2 gap-2 h-56 md:h-80 mt-4 rounded-2xl overflow-hidden">
        <div className={`col-span-4 md:col-span-2 row-span-2 ${h.cor} flex items-center justify-center text-7xl`}>{h.emoji}</div>
        {/* A galeria é fixa e nunca reordena, então o índice como key não causa problema */}
        {h.galeria.map((emoji, i) => (
          <div key={i} className={`hidden md:flex ${['bg-primaria-clara', 'bg-amber-100', 'bg-sky-100', 'bg-lime-100'][i % 4]} items-center justify-center text-4xl`}>
            {emoji}
          </div>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-3 lg:gap-10 mt-6">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h1 className="text-2xl md:text-3xl font-extrabold">{h.nome}</h1>
            <p className="text-gray-500 mt-1">
              <NotaResumo avaliacoes={resumo} mostrarTotal={false} /> {resumo.total ? `(${resumo.total} avaliações) · ` : ''}
              {h.bairro}, {h.cidade} · {descreverDistancia(distanciaAte(h))}
            </p>

            <div className="cartao flex items-center gap-4 mt-4 p-4">
              <div className="w-14 h-14 shrink-0 rounded-full bg-secundaria text-white text-xl font-extrabold flex items-center justify-center">{iniciais(h.anfitriao)}</div>
              <div>
                <p className="font-bold">Anfitrião: {h.anfitriao}</p>
                <p className="text-sm text-gray-500">{h.experiencia}</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-extrabold mb-2">Sobre</h2>
            <p className="text-gray-600 leading-relaxed">{h.descricao}</p>
          </section>

          <section>
            <h2 className="text-xl font-extrabold mb-3">O que a hospedagem oferece</h2>
            <ul className="grid gap-3 sm:grid-cols-2 text-gray-600">
              {h.comodidades.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-extrabold mb-3">Disponibilidade</h2>
            <Calendario checkin={checkin} checkout={checkout} ocupados={ocupados} aoSelecionar={selecionarDatas} />
          </section>

          <section>
            <h2 className="text-xl font-extrabold">Avaliações</h2>
            {resumo.total ? (
              <>
                <p className="text-gray-500 mb-4">
                  <span className="text-secundaria">★</span> <strong className="text-texto">{resumo.media}</strong> · {resumo.total} avaliações de tutores
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  {(todasAvaliacoes ? avaliacoes : avaliacoes.slice(0, 4)).map((avaliacao, i) => (
                    <article key={avaliacao.id} className="cartao p-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full font-bold flex items-center justify-center ${CORES_AVATAR[i % CORES_AVATAR.length]}`}>{iniciais(avaliacao.autor)}</div>
                        <div>
                          <p className="font-bold">{avaliacao.autor}</p>
                          <p className="text-xs text-gray-400">
                            {formatarMesAno(avaliacao.data)} · tutor(a) de {avaliacao.pet}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <Estrelas nota={avaliacao.nota} />
                      </div>
                      <p className="text-gray-600 text-sm mt-1">{avaliacao.texto}</p>
                    </article>
                  ))}
                </div>
                {avaliacoes.length > 4 && (
                  <button onClick={() => setTodasAvaliacoes(!todasAvaliacoes)} className="mt-4 font-bold text-primaria cursor-pointer">
                    {todasAvaliacoes ? 'Mostrar menos' : `Ver todas as ${avaliacoes.length} avaliações`}
                  </button>
                )}
              </>
            ) : (
              <p className="text-gray-500 mt-1">Esta hospedagem ainda não recebeu avaliações.</p>
            )}
          </section>
        </div>

        {/* scroll-mt-24 compensa o header fixo quando o link #reservar rola até aqui */}
        <aside id="reservar" className="mt-8 lg:mt-0 scroll-mt-24">
          <div className="cartao shadow-md p-6 lg:sticky lg:top-24">
            <p>
              <span className="text-2xl font-extrabold text-primaria">{formatarMoeda(h.preco)}</span> <span className="text-gray-500">/noite</span>
            </p>

            <div className="grid grid-cols-2 gap-2 mt-4">
              <div>
                <label htmlFor="checkin" className="rotulo">Check-in</label>
                <input id="checkin" type="date" min={hoje()} value={checkin} onChange={(e) => selecionarDatas(e.target.value, checkout)} className="campo px-2" />
              </div>
              <div>
                <label htmlFor="checkout" className="rotulo">Check-out</label>
                <input id="checkout" type="date" min={checkin ? somarDias(checkin, 1) : hoje()} value={checkout} onChange={(e) => selecionarDatas(checkin, e.target.value)} className="campo px-2" />
              </div>
            </div>

            <label htmlFor="pet" className="rotulo mt-3">Pet</label>
            {petsCompativeis.length ? (
              <select id="pet" value={petSelecionado} onChange={(e) => setPetId(e.target.value)} className="campo">
                {petsCompativeis.map((pet) => (
                  <option key={pet.id} value={pet.id}>
                    {emojiPet(pet)} {pet.nome}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-sm text-gray-500 bg-fundo rounded-xl p-3">
                {pets.dados.length ? 'Nenhum dos seus pets é aceito nesta hospedagem.' : 'Você ainda não cadastrou nenhum pet.'}{' '}
                <Link to="/pets" className="font-bold text-primaria">Cadastrar pet</Link>
              </p>
            )}

            <div className="mt-4">
              <Alerta>{erro}</Alerta>
            </div>

            <button onClick={reservar} disabled={!petsCompativeis.length} className="botao-primario w-full mt-4">
              Reservar
            </button>
            <p className="text-xs text-center text-gray-400 mt-3">Você ainda não será cobrado</p>

            <div className="border-t border-gray-200 mt-5 pt-4">
              <ResumoPreco preco={h.preco} noites={noites} />
            </div>
          </div>
        </aside>
      </div>

      <div className="lg:hidden fixed bottom-16 md:bottom-0 inset-x-0 bg-white border-t border-gray-200 px-4 py-3 flex items-center justify-between z-20">
        <p>
          <span className="text-xl font-extrabold text-primaria">{formatarMoeda(h.preco)}</span> <span className="text-sm text-gray-500">/noite</span>
        </p>
        {/* <a> comum de propósito: é âncora na mesma página, não troca de rota */}
        <a href="#reservar" className="botao-primario">Reservar</a>
      </div>
    </main>
  )
}

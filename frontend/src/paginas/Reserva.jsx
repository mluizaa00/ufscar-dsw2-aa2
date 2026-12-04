import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import { useLocalizacao } from '../contextos/LocalizacaoContext'
import { useRequisicao } from '../hooks/useRequisicao'
import { api } from '../servicos/api'
import { diasOcupados } from '../servicos/disponibilidade'
import { carregarHospedagem } from '../servicos/consultas'
import ResumoPreco, { calcularValores } from '../componentes/ResumoPreco'
import { NotaResumo } from '../componentes/Estrelas'
import { Alerta, Carregando, MensagemErro, Vazio } from '../componentes/Estados'
import { validarPeriodo } from './Hospedagem'
import { PAGAMENTOS, PORTES, descreverDistancia, emojiPet, gerarCodigoReserva, petCompativel, resumirAvaliacoes, rotuloEspecie } from '../utils/formatar'
import { contarNoites, formatarNoites, formatarPeriodo, hoje, periodosSobrepoem, somarDias } from '../utils/datas'

// Atraso artificial para simular o processamento do pagamento
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms))

export default function Reserva() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const { distanciaAte } = useLocalizacao()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    petId: params.get('pet') ?? '',
    checkin: params.get('checkin') ?? '',
    checkout: params.get('checkout') ?? '',
    observacoes: '',
    pagamento: 'pix',
  })
  const [erro, setErro] = useState('')
  const [processando, setProcessando] = useState(false)

  const hospedagem = useRequisicao(`hospedagem-${id}`, (sinal) => carregarHospedagem(id, sinal))
  const pets = useRequisicao(`/pets?usuarioId=${usuario.id}&ativo=true`)
  const minhasReservas = useRequisicao(`/reservas?usuarioId=${usuario.id}&status_ne=cancelada`)

  const falha = hospedagem.erro ?? pets.erro ?? minhasReservas.erro
  if (falha) return <MensagemErro erro={falha} aoTentarDeNovo={hospedagem.recarregar} />
  if (hospedagem.carregando || pets.carregando || minhasReservas.carregando) return <Carregando />

  const h = hospedagem.dados
  const petsCompativeis = pets.dados.filter((pet) => petCompativel(h, pet))
  const noites = contarNoites(form.checkin, form.checkout)
  // Valores de input e da URL são sempre string e o id do json-server é número, por isso o String()
  const petEscolhido = petsCompativeis.some((p) => String(p.id) === form.petId) ? form.petId : String(petsCompativeis[0]?.id ?? '')
  const alterar = (campo, valor) => {
    // Spread cria um objeto novo: o React compara o estado por referência e só re-renderiza se for outro objeto
    setForm({ ...form, [campo]: valor })
    setErro('')
  }

  if (!petsCompativeis.length) {
    return (
      <main className="max-w-lg mx-auto px-4 py-10">
        <Vazio emoji="🐾" titulo="Nenhum pet compatível" texto={`A ${h.nome} não aceita nenhum dos seus pets cadastrados.`}>
          <div className="grid gap-3 mt-5 sm:grid-cols-2">
            <Link to="/pets" className="botao-primario">Cadastrar pet</Link>
            <Link to="/busca" className="botao-secundario">Voltar à busca</Link>
          </div>
        </Vazio>
      </main>
    )
  }

  const confirmar = async () => {
    setErro('')
    const pet = petsCompativeis.find((p) => String(p.id) === petEscolhido)
    // return setErro(...) é atalho para mostrar o erro e sair da função na mesma linha
    if (!pet) return setErro('Escolha qual pet vai se hospedar.')

    setProcessando(true)
    try {
      // Busca as reservas de novo na hora de pagar porque alguém pode ter reservado depois que a página carregou
      const reservasHospedagem = await api.get(`/reservas?hospedagemId=${h.id}&status_ne=cancelada`)
      const problema = validarPeriodo({ ...form, ocupados: diasOcupados(h, reservasHospedagem) })
      if (problema) throw new Error(problema)

      const conflitoPet = minhasReservas.dados.find(
        (r) => r.petId === pet.id && periodosSobrepoem(r.checkin, r.checkout, form.checkin, form.checkout),
      )
      if (conflitoPet) throw new Error(`${pet.nome} já tem outra reserva nesse período (${formatarPeriodo(conflitoPet.checkin, conflitoPet.checkout)}).`)

      await esperar(1200)
      const criada = await api.post('/reservas', {
        codigo: gerarCodigoReserva(),
        usuarioId: usuario.id,
        hospedagemId: h.id,
        petId: pet.id,
        checkin: form.checkin,
        checkout: form.checkout,
        noites,
        ...calcularValores(h.preco, noites),
        pagamento: form.pagamento,
        observacoes: form.observacoes.trim(),
        status: 'confirmada',
        avaliada: false,
        criadaEm: new Date().toISOString(),
      })
      // replace: o voltar do navegador não retorna ao formulário já pago; no sucesso processando não volta a false porque a página desmonta
      navegar(`/reservas/${criada.id}/confirmacao`, { replace: true })
    } catch (falhaReserva) {
      setErro(falhaReserva.message)
      setProcessando(false)
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 md:px-6 py-6">
      <Link to={`/hospedagens/${h.id}?checkin=${form.checkin}&checkout=${form.checkout}`} className="text-sm font-semibold text-primaria">
        ← Voltar para a hospedagem
      </Link>
      <h1 className="text-2xl md:text-3xl font-extrabold mt-3">Confirmar reserva</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px] lg:gap-8">
        <div className="space-y-6">
          <section className="cartao p-5">
            <h2 className="font-extrabold text-lg mb-3">Qual pet vai se hospedar?</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {petsCompativeis.map((pet) => (
                <label key={pet.id} className="opcao-selecionavel">
                  <input type="radio" name="pet" checked={petEscolhido === String(pet.id)} onChange={() => alterar('petId', String(pet.id))} className="accent-primaria" />
                  <span className="text-3xl">{emojiPet(pet)}</span>
                  <span>
                    <strong className="block">{pet.nome}</strong>
                    <span className="text-sm text-gray-500">
                      {rotuloEspecie(pet)} · {PORTES[pet.porte].toLowerCase()}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="cartao p-5">
            <h2 className="font-extrabold text-lg mb-3">Período</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="checkin" className="rotulo">Check-in</label>
                <input id="checkin" type="date" min={hoje()} value={form.checkin} onChange={(e) => alterar('checkin', e.target.value)} className="campo" />
              </div>
              <div>
                <label htmlFor="checkout" className="rotulo">Check-out</label>
                <input id="checkout" type="date" min={form.checkin ? somarDias(form.checkin, 1) : hoje()} value={form.checkout} onChange={(e) => alterar('checkout', e.target.value)} className="campo" />
              </div>
            </div>
            {noites > 0 && (
              <p className="text-sm text-gray-500 mt-2">
                {formatarPeriodo(form.checkin, form.checkout)} · {formatarNoites(noites)}
              </p>
            )}
          </section>

          <section className="cartao p-5">
            <label htmlFor="observacoes" className="font-extrabold text-lg mb-3 block">Observações</label>
            <textarea id="observacoes" rows="3" maxLength={500} value={form.observacoes} onChange={(e) => alterar('observacoes', e.target.value)} placeholder="Alguma observação especial? Ex.: alergias, horário da ração, remédios..." className="campo resize-none" />
            <p className="text-xs text-gray-400 text-right mt-1">{form.observacoes.length}/500</p>
          </section>

          <section className="cartao p-5">
            <h2 className="font-extrabold text-lg mb-3">Forma de pagamento</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(PAGAMENTOS).map(([valor, rotulo]) => (
                <label key={valor} className="opcao-selecionavel">
                  <input type="radio" name="pagamento" checked={form.pagamento === valor} onChange={() => alterar('pagamento', valor)} className="accent-primaria" />
                  <span className="text-2xl">{valor === 'pix' ? '⚡' : '💳'}</span>
                  <span className="font-bold">{rotulo}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside>
          <div className="cartao shadow-md p-5 lg:sticky lg:top-24">
            <div className="flex gap-3 items-center pb-4 border-b border-gray-200">
              <div className={`w-16 h-16 shrink-0 rounded-xl ${h.cor} flex items-center justify-center text-3xl`}>{h.emoji}</div>
              <div>
                <p className="font-extrabold">{h.nome}</p>
                <p className="text-sm text-gray-500">
                  <NotaResumo avaliacoes={resumirAvaliacoes(h.avaliacoes)} mostrarTotal={false} /> · {descreverDistancia(distanciaAte(h))}
                </p>
              </div>
            </div>

            <div className="py-4">
              <ResumoPreco preco={h.preco} noites={noites} destaque />
            </div>

            <Alerta>{erro}</Alerta>

            <button onClick={confirmar} disabled={processando || noites <= 0} className="botao-primario w-full mt-4">
              {processando ? 'Processando pagamento...' : 'Confirmar e pagar'}
            </button>
            <p className="text-xs text-center text-gray-400 mt-3">Pagamento simulado · nenhum valor é cobrado de verdade</p>
          </div>
        </aside>
      </div>
    </main>
  )
}

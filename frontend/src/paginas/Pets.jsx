import { useState } from 'react'
import { useAuth } from '../contextos/AuthContext'
import { useAviso } from '../contextos/AvisoContext'
import { useRequisicao } from '../hooks/useRequisicao'
import { api } from '../servicos/api'
import Modal, { ModalConfirmacao } from '../componentes/Modal'
import { Alerta, Carregando, ErroCampo, MensagemErro, Vazio } from '../componentes/Estados'
import { PORTES, emojiPet, rotuloEspecie, rotuloIdade, statusReserva } from '../utils/formatar'

const CORES = ['bg-secundaria-clara', 'bg-sky-100', 'bg-lime-100', 'bg-amber-100', 'bg-rose-100', 'bg-primaria-clara']
const PET_VAZIO = { nome: '', especie: 'cao', sexo: 'macho', idade: '', porte: 'medio', descricao: '' }

export const validarPet = (pet) => {
  const erros = {}
  if (!pet.nome.trim()) erros.nome = 'Informe o nome do pet.'
  const idade = Number(pet.idade)
  if (pet.idade === '' || !Number.isInteger(idade) || idade < 0 || idade > 30) erros.idade = 'Informe uma idade entre 0 e 30 anos.'
  return erros
}

function FormularioPet({ inicial, aoSalvar, aoFechar }) {
  // O modal é montado do zero a cada abertura (renderização condicional), então o useState pega o "inicial" atual
  const [pet, setPet] = useState(inicial)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [salvando, setSalvando] = useState(false)

  const alterar = (evento) => {
    const { name, value } = evento.target
    const proximo = { ...pet, [name]: value }
    // Gato não tem porte grande: ao trocar a espécie corrige o porte para um valor válido
    if (name === 'especie' && value === 'gato' && pet.porte === 'grande') proximo.porte = 'medio'
    setPet(proximo)
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    const novos = validarPet(pet)
    setErros(novos)
    if (Object.keys(novos).length) return
    setSalvando(true)
    try {
      await aoSalvar({ ...pet, nome: pet.nome.trim(), descricao: pet.descricao.trim(), idade: Number(pet.idade) })
    } catch (falha) {
      setErroGeral(falha.message)
      setSalvando(false)
    }
  }

  return (
    <Modal titulo={inicial.id ? `Editar ${inicial.nome}` : 'Novo pet'} aoFechar={aoFechar}>
      <form onSubmit={enviar} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <label htmlFor="pet-nome" className="rotulo">Nome</label>
          <input id="pet-nome" name="nome" value={pet.nome} onChange={alterar} placeholder="Ex.: Thor" className={`campo ${erros.nome ? 'campo-invalido' : ''}`} />
          <ErroCampo mensagem={erros.nome} />
        </div>
        <div>
          <label htmlFor="pet-especie" className="rotulo">Espécie</label>
          <select id="pet-especie" name="especie" value={pet.especie} onChange={alterar} className="campo">
            <option value="cao">🐶 Cão</option>
            <option value="gato">🐱 Gato</option>
          </select>
        </div>
        <div>
          <label htmlFor="pet-sexo" className="rotulo">Sexo</label>
          <select id="pet-sexo" name="sexo" value={pet.sexo} onChange={alterar} className="campo">
            <option value="macho">Macho</option>
            <option value="femea">Fêmea</option>
          </select>
        </div>
        <div>
          <label htmlFor="pet-idade" className="rotulo">Idade (anos)</label>
          <input id="pet-idade" name="idade" type="number" min="0" max="30" value={pet.idade} onChange={alterar} className={`campo ${erros.idade ? 'campo-invalido' : ''}`} />
          <ErroCampo mensagem={erros.idade} />
        </div>
        <div>
          <label htmlFor="pet-porte" className="rotulo">Porte</label>
          <select id="pet-porte" name="porte" value={pet.porte} onChange={alterar} className="campo">
            {Object.entries(PORTES)
              .filter(([valor]) => pet.especie === 'cao' || valor !== 'grande')
              .map(([valor, rotulo]) => (
                <option key={valor} value={valor}>{rotulo}</option>
              ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pet-descricao" className="rotulo">Sobre o pet</label>
          <textarea id="pet-descricao" name="descricao" rows="3" maxLength={300} value={pet.descricao} onChange={alterar} placeholder="Raça, temperamento, cuidados especiais..." className="campo resize-none" />
        </div>
        <div className="sm:col-span-2 space-y-3">
          <Alerta>{erroGeral}</Alerta>
          <button type="submit" disabled={salvando} className="botao-primario w-full">
            {salvando ? 'Salvando...' : 'Salvar pet'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Pets() {
  const { usuario } = useAuth()
  const avisar = useAviso()
  const [editando, setEditando] = useState(null)
  const [removendo, setRemovendo] = useState(null)
  const [processando, setProcessando] = useState(false)
  const pets = useRequisicao(`/pets?usuarioId=${usuario.id}&ativo=true`)
  const reservas = useRequisicao(`/reservas?usuarioId=${usuario.id}&status_ne=cancelada`)

  const falha = pets.erro ?? reservas.erro
  if (falha) return <MensagemErro erro={falha} aoTentarDeNovo={() => { pets.recarregar(); reservas.recarregar() }} />
  if (pets.carregando || reservas.carregando) return <Carregando texto="Chamando seus pets..." />

  const reservasDoPet = (pet) => reservas.dados.filter((r) => r.petId === pet.id)
  const temReservaFutura = (pet) => reservasDoPet(pet).some((r) => ['confirmada', 'andamento'].includes(statusReserva(r)))

  const salvar = async (dados) => {
    const { id, ...campos } = dados
    if (id) await api.patch(`/pets/${id}`, campos)
    else await api.post('/pets', { ...campos, usuarioId: usuario.id, ativo: true })
    avisar(id ? `${dados.nome} foi atualizado(a).` : `${dados.nome} foi cadastrado(a)!`)
    setEditando(null)
    pets.recarregar()
  }

  const remover = async () => {
    setProcessando(true)
    try {
      // Remoção lógica: marca ativo=false para manter o histórico das reservas que apontam para o pet
      await api.patch(`/pets/${removendo.id}`, { ativo: false })
      avisar(`${removendo.nome} foi removido(a).`)
      setRemovendo(null)
      pets.recarregar()
    } catch (erro) {
      avisar(erro.message, 'erro')
    } finally {
      setProcessando(false)
    }
  }

  const pedirRemocao = (pet) => {
    if (temReservaFutura(pet)) avisar(`${pet.nome} tem reservas ativas. Cancele-as antes de remover.`, 'erro')
    else setRemovendo(pet)
  }

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold">Meus pets</h1>
          <p className="text-gray-500 mt-1">Os pets cadastrados na sua conta.</p>
        </div>
        <button onClick={() => setEditando(PET_VAZIO)} className="botao-primario">+ Novo pet</button>
      </div>

      {pets.dados.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pets.dados.map((pet, i) => {
            const quantidade = reservasDoPet(pet).length
            return (
              <article key={pet.id} className="cartao overflow-hidden flex flex-col">
                <div className={`h-36 ${CORES[i % CORES.length]} flex items-center justify-center text-7xl`}>{emojiPet(pet)}</div>
                <div className="p-5 flex-1 flex flex-col">
                  <h2 className="text-xl font-extrabold">{pet.nome}</h2>
                  <div className="flex flex-wrap gap-2 mt-2 text-xs font-bold">
                    <span className="px-3 py-1 rounded-full bg-primaria-clara text-primaria">{rotuloEspecie(pet)}</span>
                    <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600">{rotuloIdade(pet.idade)}</span>
                    <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600">Porte {PORTES[pet.porte].toLowerCase()}</span>
                  </div>
                  {pet.descricao && <p className="text-sm text-gray-500 mt-3">{pet.descricao}</p>}
                  <p className="text-sm font-semibold text-primaria mt-3 flex-1">
                    {quantidade ? `${quantidade} ${quantidade === 1 ? 'hospedagem' : 'hospedagens'}` : 'Nenhuma hospedagem ainda'}
                  </p>
                  <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                    {/* Idade vira string porque o value do input type="number" é sempre string */}
                    <button onClick={() => setEditando({ ...pet, idade: String(pet.idade) })} className="flex-1 py-2 rounded-xl border border-gray-300 font-semibold text-sm hover:bg-fundo cursor-pointer">
                      ✏️ Editar
                    </button>
                    <button onClick={() => pedirRemocao(pet)} className="flex-1 py-2 rounded-xl border border-perigo text-perigo font-semibold text-sm hover:bg-red-50 cursor-pointer">
                      Remover
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <Vazio emoji="🐾" titulo="Nenhum pet cadastrado" texto="Cadastre seu primeiro pet para poder fazer reservas.">
          <button onClick={() => setEditando(PET_VAZIO)} className="botao-primario mt-4">Cadastrar pet</button>
        </Vazio>
      )}

      {editando && <FormularioPet inicial={editando} aoSalvar={salvar} aoFechar={() => setEditando(null)} />}

      {removendo && (
        <ModalConfirmacao
          titulo={`Remover ${removendo.nome}?`}
          texto="O pet será removido da sua conta. O histórico de reservas anteriores continua salvo."
          rotuloConfirmar="Sim, remover"
          perigoso
          processando={processando}
          aoConfirmar={remover}
          aoFechar={() => setRemovendo(null)}
        />
      )}
    </main>
  )
}

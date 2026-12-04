import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import { useAviso } from '../contextos/AvisoContext'
import { useRequisicao } from '../hooks/useRequisicao'
import { Alerta, ErroCampo } from '../componentes/Estados'
import { ModalConfirmacao } from '../componentes/Modal'
import { formatarTelefone, iniciais, statusReserva } from '../utils/formatar'
import { formatarMesAno } from '../utils/datas'

const validarPerfil = (dados) => {
  const erros = {}
  if (dados.nome.trim().split(/\s+/).length < 2) erros.nome = 'Informe nome e sobrenome.'
  if (dados.telefone.replace(/\D/g, '').length < 10) erros.telefone = 'Telefone incompleto.'
  if (!dados.cidade.trim()) erros.cidade = 'Informe sua cidade.'
  return erros
}

export default function Perfil() {
  const { usuario, atualizarPerfil, sair } = useAuth()
  const avisar = useAviso()
  const navegar = useNavigate()
  // null é modo leitura; um objeto é o rascunho do formulário, separado do usuario até salvar
  const [editando, setEditando] = useState(null)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)
  const pets = useRequisicao(`/pets?usuarioId=${usuario.id}&ativo=true`)
  const reservas = useRequisicao(`/reservas?usuarioId=${usuario.id}`)

  const estatistica = (requisicao, calcular) => (requisicao.dados ? calcular(requisicao.dados) : '–')
  const estatisticas = [
    { rotulo: 'Pets', valor: estatistica(pets, (lista) => lista.length) },
    { rotulo: 'Reservas', valor: estatistica(reservas, (lista) => lista.length) },
    { rotulo: 'Ativas', valor: estatistica(reservas, (lista) => lista.filter((r) => ['confirmada', 'andamento'].includes(statusReserva(r))).length) },
  ]

  const alterar = (evento) => {
    const { name, value } = evento.target
    setEditando({ ...editando, [name]: name === 'telefone' ? formatarTelefone(value) : value })
  }

  const salvar = async (evento) => {
    evento.preventDefault()
    setErroGeral('')
    const novos = validarPerfil(editando)
    setErros(novos)
    if (Object.keys(novos).length) return
    setSalvando(true)
    try {
      await atualizarPerfil({
        nome: editando.nome.trim(),
        telefone: editando.telefone,
        cidade: editando.cidade.trim(),
        bairro: editando.bairro.trim(),
      })
      avisar('Dados atualizados com sucesso.')
      setEditando(null)
    } catch (falha) {
      setErroGeral(falha.message)
    // finally roda tanto no sucesso quanto no erro
    } finally {
      setSalvando(false)
    }
  }

  const encerrarSessao = () => {
    sair()
    navegar('/', { replace: true })
  }

  const dadosPessoais = [
    { campo: 'email', rotulo: 'E-mail', editavel: false },
    { campo: 'telefone', rotulo: 'Telefone', editavel: true, tipo: 'tel' },
    { campo: 'cidade', rotulo: 'Cidade', editavel: true },
    { campo: 'bairro', rotulo: 'Bairro', editavel: true },
  ]

  return (
    <main className="max-w-4xl mx-auto px-4 md:px-6 py-6">
      <h1 className="text-2xl md:text-3xl font-extrabold mb-6">Meu perfil</h1>

      <div className="grid gap-6 md:grid-cols-[280px_1fr]">
        <section className="cartao p-6 text-center h-fit">
          <div className="w-24 h-24 mx-auto rounded-full bg-primaria text-white text-3xl font-extrabold flex items-center justify-center">{iniciais(usuario.nome)}</div>
          <h2 className="text-xl font-extrabold mt-4">{usuario.nome}</h2>
          {usuario.criadoEm && <p className="text-sm text-gray-500">Tutor(a) desde {formatarMesAno(usuario.criadoEm).toLowerCase()}</p>}

          <div className="grid grid-cols-3 gap-2 mt-6">
            {estatisticas.map(({ rotulo, valor }) => (
              <div key={rotulo} className="bg-fundo rounded-xl py-3">
                <p className="text-xl font-extrabold text-primaria">{valor}</p>
                <p className="text-xs text-gray-500">{rotulo}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className="cartao p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-extrabold text-lg">Dados pessoais</h2>
              {!editando && (
                <button onClick={() => { setEditando({ nome: usuario.nome, telefone: usuario.telefone ?? '', cidade: usuario.cidade ?? '', bairro: usuario.bairro ?? '' }); setErros({}) }} className="text-sm font-bold text-primaria cursor-pointer">
                  ✏️ Editar
                </button>
              )}
            </div>

            {editando ? (
              <form onSubmit={salvar} className="grid gap-4 sm:grid-cols-2" noValidate>
                <div className="sm:col-span-2">
                  <label htmlFor="perfil-nome" className="rotulo">Nome completo</label>
                  <input id="perfil-nome" name="nome" value={editando.nome} onChange={alterar} className={`campo ${erros.nome ? 'campo-invalido' : ''}`} />
                  <ErroCampo mensagem={erros.nome} />
                </div>
                {dadosPessoais.filter((d) => d.editavel).map(({ campo, rotulo, tipo }) => (
                  <div key={campo}>
                    <label htmlFor={`perfil-${campo}`} className="rotulo">{rotulo}</label>
                    <input id={`perfil-${campo}`} name={campo} type={tipo ?? 'text'} value={editando[campo]} onChange={alterar} className={`campo ${erros[campo] ? 'campo-invalido' : ''}`} />
                    <ErroCampo mensagem={erros[campo]} />
                  </div>
                ))}
                <div className="sm:col-span-2 space-y-3">
                  <Alerta>{erroGeral}</Alerta>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => setEditando(null)} className="botao-secundario">Cancelar</button>
                    <button type="submit" disabled={salvando} className="botao-primario">{salvando ? 'Salvando...' : 'Salvar'}</button>
                  </div>
                </div>
              </form>
            ) : (
              <dl className="grid gap-4 sm:grid-cols-2">
                {dadosPessoais.map(({ campo, rotulo }) => (
                  <div key={campo}>
                    <dt className="text-sm text-gray-500">{rotulo}</dt>
                    <dd className="font-semibold">{usuario[campo] || '—'}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className="cartao divide-y divide-gray-100">
            <Link to="/pets" className="flex items-center justify-between p-4 hover:bg-fundo">
              <span className="font-semibold">🐶 Meus pets</span><span className="text-gray-400">›</span>
            </Link>
            <Link to="/reservas" className="flex items-center justify-between p-4 hover:bg-fundo">
              <span className="font-semibold">📅 Minhas reservas</span><span className="text-gray-400">›</span>
            </Link>
            <button onClick={() => setConfirmandoSaida(true)} className="w-full flex items-center justify-between p-4 hover:bg-red-50 text-perigo cursor-pointer">
              <span className="font-semibold">🚪 Sair da conta</span><span>›</span>
            </button>
          </section>
        </div>
      </div>

      {confirmandoSaida && (
        <ModalConfirmacao titulo="Sair da conta?" texto="Você precisará entrar de novo para fazer reservas." rotuloConfirmar="Sair" perigoso aoConfirmar={encerrarSessao} aoFechar={() => setConfirmandoSaida(false)} />
      )}
    </main>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import { useAviso } from '../contextos/AvisoContext'
import PainelBoasVindas from '../componentes/PainelBoasVindas'
import { Alerta, ErroCampo } from '../componentes/Estados'
import { formatarTelefone } from '../utils/formatar'

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VAZIO = { nome: '', email: '', telefone: '', cidade: '', bairro: '', senha: '', confirmar: '', termos: false }

export const validarCadastro = (form) => {
  const erros = {}
  if (form.nome.trim().split(/\s+/).length < 2) erros.nome = 'Informe nome e sobrenome.'
  if (!EMAIL_VALIDO.test(form.email.trim())) erros.email = 'Informe um e-mail válido.'
  if (form.telefone.replace(/\D/g, '').length < 10) erros.telefone = 'Telefone incompleto.'
  if (!form.cidade.trim()) erros.cidade = 'Informe sua cidade.'
  if (form.senha.length < 6) erros.senha = 'A senha precisa ter pelo menos 6 caracteres.'
  if (form.confirmar !== form.senha) erros.confirmar = 'As senhas não conferem.'
  if (!form.termos) erros.termos = 'Você precisa aceitar os termos de uso.'
  return erros
}

export default function Cadastro() {
  const { cadastrar } = useAuth()
  const avisar = useAviso()
  const navegar = useNavigate()
  const [form, setForm] = useState(VAZIO)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  const alterar = (evento) => {
    const { name, value, type, checked } = evento.target
    // Checkbox usa checked e não value; o telefone passa pela máscara a cada tecla
    const valor = type === 'checkbox' ? checked : name === 'telefone' ? formatarTelefone(value) : value
    setForm({ ...form, [name]: valor })
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    setErroGeral('')
    const novos = validarCadastro(form)
    setErros(novos)
    if (Object.keys(novos).length) return
    setEnviando(true)
    try {
      // Tira confirmar e termos do objeto para não gravá-los no banco
      const { confirmar: _confirmar, termos: _termos, ...dados } = form
      const criado = await cadastrar({ ...dados, nome: dados.nome.trim(), cidade: dados.cidade.trim(), bairro: dados.bairro.trim() })
      avisar(`Bem-vinda(o), ${criado.nome.split(' ')[0]}! Cadastre seus pets para reservar.`)
      navegar('/busca', { replace: true })
    } catch (erro) {
      setErroGeral(erro.message)
      setEnviando(false)
    }
  }

  // Função chamada como {campo(...)} e não componente <Campo />: um componente definido aqui seria recriado a cada render e o input perderia o foco
  const campo = (nome, rotulo, props = {}) => (
    <div className={props.largo ? 'sm:col-span-2' : ''}>
      <label htmlFor={nome} className="rotulo">{rotulo}</label>
      <input
        id={nome}
        name={nome}
        value={form[nome]}
        onChange={alterar}
        type={props.tipo ?? 'text'}
        placeholder={props.placeholder}
        autoComplete={props.autoComplete}
        className={`campo ${erros[nome] ? 'campo-invalido' : ''}`}
      />
      <ErroCampo mensagem={erros[nome]} />
    </div>
  )

  return (
    <main className="min-h-screen md:grid md:grid-cols-2">
      <PainelBoasVindas titulo="Crie sua conta de tutor.">
        <ul className="mt-8 space-y-4 text-lg text-white/90">
          <li>✅ Busque hospedagens perto de você</li>
          <li>✅ Veja avaliações de outros tutores</li>
          <li>✅ Reserve e pague em poucos cliques</li>
        </ul>
      </PainelBoasVindas>

      <section className="flex items-center justify-center p-6 min-h-screen">
        <div className="w-full max-w-lg">
          <p className="md:hidden text-3xl font-extrabold text-primaria text-center mb-8">🐾 Hospetagem</p>

          <Link to="/" className="text-sm font-semibold text-primaria">← Voltar</Link>
          <h2 className="text-2xl font-extrabold mt-4">Criar conta</h2>
          <p className="text-gray-500 mt-1">Leva menos de um minuto.</p>

          <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={enviar} noValidate>
            <div className="sm:col-span-2">
              <Alerta>{erroGeral}</Alerta>
            </div>
            {campo('nome', 'Nome completo', { largo: true, placeholder: 'Ana Clara Ribeiro', autoComplete: 'name' })}
            {campo('email', 'E-mail', { largo: true, tipo: 'email', placeholder: 'voce@email.com', autoComplete: 'email' })}
            {campo('telefone', 'Telefone', { tipo: 'tel', placeholder: '(16) 99999-9999', autoComplete: 'tel' })}
            {campo('cidade', 'Cidade', { placeholder: 'São Carlos, SP' })}
            {campo('bairro', 'Bairro', { largo: true, placeholder: 'Centro' })}
            {campo('senha', 'Senha', { tipo: 'password', placeholder: 'Mínimo 6 caracteres', autoComplete: 'new-password' })}
            {campo('confirmar', 'Confirmar senha', { tipo: 'password', placeholder: 'Repita a senha', autoComplete: 'new-password' })}
            <div className="sm:col-span-2">
              <label className="flex items-start gap-2 text-sm text-gray-600">
                <input type="checkbox" name="termos" checked={form.termos} onChange={alterar} className="mt-1 accent-primaria" />
                Li e aceito os termos de uso da Hospetagem.
              </label>
              <ErroCampo mensagem={erros.termos} />
            </div>
            <button type="submit" disabled={enviando} className="botao-primario sm:col-span-2">
              {enviando ? 'Criando conta...' : 'Criar conta'}
            </button>
          </form>

          <p className="text-center text-sm mt-8 text-gray-500">
            Já tem conta?{' '}
            <Link to="/" className="font-bold text-primaria">Entrar</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

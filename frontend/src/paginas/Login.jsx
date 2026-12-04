import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import PainelBoasVindas from '../componentes/PainelBoasVindas'
import { Alerta, ErroCampo } from '../componentes/Estados'

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { entrar } = useAuth()
  const navegar = useNavigate()
  const { state } = useLocation()
  const [form, setForm] = useState({ email: '', senha: '' })
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Propriedade computada: um único handler atualiza o campo cujo atributo name disparou o evento
  const alterar = (evento) => setForm({ ...form, [evento.target.name]: evento.target.value })

  const validar = () => {
    const novos = {}
    if (!EMAIL_VALIDO.test(form.email.trim())) novos.email = 'Informe um e-mail válido.'
    if (!form.senha) novos.senha = 'Informe sua senha.'
    setErros(novos)
    return Object.keys(novos).length === 0
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    setErroGeral('')
    if (!validar()) return
    setEnviando(true)
    try {
      await entrar(form.email, form.senha)
      // Volta para a página que o usuário tentou abrir antes de cair no login (state enviado pela RotaProtegida)
      navegar(state?.destino ?? '/busca', { replace: true })
    } catch (erro) {
      setErroGeral(erro.message)
      setEnviando(false)
    }
  }

  return (
    <main className="min-h-screen md:grid md:grid-cols-2">
      <PainelBoasVindas titulo="Seu pet bem cuidado enquanto você viaja.">
        <p className="mt-4 text-lg text-white/80">Encontre anfitriões de confiança perto de você.</p>
        <p className="text-8xl mt-10">🐶🐱</p>
      </PainelBoasVindas>

      <section className="flex items-center justify-center p-6 min-h-screen">
        <div className="w-full max-w-sm">
          <p className="md:hidden text-3xl font-extrabold text-primaria text-center mb-10">🐾 Hospetagem</p>

          <h2 className="text-2xl font-extrabold">Entrar</h2>
          <p className="text-gray-500 mt-1">Que bom te ver de novo!</p>

          {/* noValidate desliga os balões de validação do navegador para usar as mensagens próprias */}
          <form className="mt-6 space-y-4" onSubmit={enviar} noValidate>
            <Alerta>{erroGeral}</Alerta>
            <div>
              <label htmlFor="email" className="rotulo">E-mail</label>
              <input id="email" name="email" type="email" autoComplete="email" placeholder="voce@email.com" value={form.email} onChange={alterar} className={`campo ${erros.email ? 'campo-invalido' : ''}`} />
              <ErroCampo mensagem={erros.email} />
            </div>
            <div>
              <label htmlFor="senha" className="rotulo">Senha</label>
              <input id="senha" name="senha" type="password" autoComplete="current-password" placeholder="Sua senha" value={form.senha} onChange={alterar} className={`campo ${erros.senha ? 'campo-invalido' : ''}`} />
              <ErroCampo mensagem={erros.senha} />
            </div>
            <button type="submit" disabled={enviando} className="botao-primario w-full">
              {enviando ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <p className="text-center text-sm mt-8 text-gray-500">
            Ainda não tem conta?{' '}
            <Link to="/cadastro" className="font-bold text-primaria">
              Cadastre-se
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

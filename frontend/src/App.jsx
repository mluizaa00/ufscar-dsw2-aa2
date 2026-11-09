import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './contextos/AuthContext'
import { AvisoProvider } from './contextos/AvisoContext'
import { LocalizacaoProvider } from './contextos/LocalizacaoContext'
import Layout from './componentes/Layout'
import { RotaProtegida, RotaPublica } from './componentes/Rotas'
import Login from './paginas/Login'
import Cadastro from './paginas/Cadastro'
import Busca from './paginas/Busca'
import Hospedagem from './paginas/Hospedagem'
import Reserva from './paginas/Reserva'
import Pagamento from './paginas/Pagamento'
import Reservas from './paginas/Reservas'
import Pets from './paginas/Pets'
import Perfil from './paginas/Perfil'
import NaoEncontrada from './paginas/NaoEncontrada'

const TITULOS = [
  [/^\/$/, 'Entrar'],
  [/^\/cadastro/, 'Criar conta'],
  [/^\/busca/, 'Buscar hospedagem'],
  [/^\/hospedagens\/\d+\/reservar/, 'Confirmar reserva'],
  [/^\/hospedagens\/\d+/, 'Hospedagem'],
  [/^\/reservas\/\d+\/confirmacao/, 'Pagamento aprovado'],
  [/^\/reservas/, 'Minhas reservas'],
  [/^\/pets/, 'Meus pets'],
  [/^\/perfil/, 'Meu perfil'],
]

function AjustesDeNavegacao() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const titulo = TITULOS.find(([padrao]) => padrao.test(pathname))?.[1]
    document.title = titulo ? `${titulo} · Hospetagem` : 'Hospetagem'
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LocalizacaoProvider>
          <AvisoProvider>
            <AjustesDeNavegacao />
            <Routes>
              <Route element={<RotaPublica />}>
                <Route path="/" element={<Login />} />
                <Route path="/cadastro" element={<Cadastro />} />
              </Route>
              <Route element={<RotaProtegida />}>
                <Route element={<Layout />}>
                  <Route path="/busca" element={<Busca />} />
                  <Route path="/hospedagens/:id" element={<Hospedagem />} />
                  <Route path="/hospedagens/:id/reservar" element={<Reserva />} />
                  <Route path="/reservas" element={<Reservas />} />
                  <Route path="/reservas/:id/confirmacao" element={<Pagamento />} />
                  <Route path="/pets" element={<Pets />} />
                  <Route path="/perfil" element={<Perfil />} />
                </Route>
              </Route>
              <Route path="*" element={<NaoEncontrada />} />
            </Routes>
          </AvisoProvider>
        </LocalizacaoProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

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

// Componente separado para poder chamar useLocation, que precisa estar dentro do BrowserRouter
function AjustesDeNavegacao() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Depende só do pathname: mudar a query (?q=...) não rola a página para o topo
    window.scrollTo(0, 0)
  }, [pathname])

  const titulo = TITULOS.find(([padrao]) => padrao.test(pathname))?.[1]
  // O <title> fica dentro do div#root no JSX, mas o React 19 trata como metadado e o insere no <head>, onde o navegador lê o nome da aba
  return <title>{titulo ? `${titulo} · Hospetagem` : 'Hospetagem'}</title>
}

export default function App() {
  return (
    // BrowserRouter usa a History API (pushState): a URL muda sem recarregar a página
    <BrowserRouter>
      <AuthProvider>
        {/* A ordem importa: LocalizacaoProvider chama useAuth, então precisa ficar dentro do AuthProvider */}
        <LocalizacaoProvider>
          <AvisoProvider>
            <AjustesDeNavegacao />
            <Routes>
              {/* Rota sem path é rota de layout: só envolve as filhas, que aparecem no <Outlet /> dela */}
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
              {/* Curinga: casa com qualquer URL que nenhuma rota acima pegou */}
              <Route path="*" element={<NaoEncontrada />} />
            </Routes>
          </AvisoProvider>
        </LocalizacaoProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

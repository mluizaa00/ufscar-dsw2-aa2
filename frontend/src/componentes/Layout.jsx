import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'
import { iniciais } from '../utils/formatar'

const LINKS = [
  { para: '/busca', texto: 'Buscar', icone: '🔍' },
  { para: '/pets', texto: 'Pets', icone: '🐶' },
  { para: '/reservas', texto: 'Reservas', icone: '📅' },
  { para: '/perfil', texto: 'Perfil', icone: '👤' },
]

const ROTAS_DE_BUSCA = ['/busca', '/hospedagens']

export default function Layout() {
  const { usuario } = useAuth()
  const { pathname } = useLocation()
  const naBusca = ROTAS_DE_BUSCA.some((rota) => pathname.startsWith(rota))

  // Função que devolve função: fixa o "para" e entrega ao NavLink a função que recebe { isActive }
  const ativoNoTopo = (para) => ({ isActive }) =>
    isActive || (para === '/busca' && naBusca) ? 'text-primaria' : 'hover:text-primaria'

  const ativoNaBarra = (para) => ({ isActive }) => {
    const ativo = isActive || (para === '/busca' && naBusca)
    return `flex flex-col items-center py-2 text-xs ${ativo ? 'font-bold text-primaria' : 'font-semibold text-gray-500'}`
  }

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link to="/busca" className="text-xl md:text-2xl font-extrabold text-primaria">
            🐾 Hospetagem
          </Link>
          <nav className="hidden md:flex items-center gap-8 font-semibold text-gray-500">
            {LINKS.slice(0, 3).map((link) => (
              // NavLink aceita função em className e passa isActive = true quando a URL bate com o "to"
              <NavLink key={link.para} to={link.para} className={ativoNoTopo(link.para)}>
                {link.texto}
              </NavLink>
            ))}
            <NavLink
              to="/perfil"
              title="Meu perfil"
              className={({ isActive }) =>
                `w-10 h-10 rounded-full font-bold flex items-center justify-center ${
                  isActive ? 'bg-primaria text-white' : 'bg-primaria-clara text-primaria'
                }`
              }
            >
              {iniciais(usuario?.nome)}
            </NavLink>
          </nav>
        </div>
      </header>

      {/* Outlet é onde o React Router renderiza a página filha que casou com a URL */}
      <Outlet />

      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 grid grid-cols-4 z-30">
        {LINKS.map((link) => (
          <NavLink key={link.para} to={link.para} className={ativoNaBarra(link.para)}>
            <span className="text-xl">{link.icone}</span>
            {link.texto}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

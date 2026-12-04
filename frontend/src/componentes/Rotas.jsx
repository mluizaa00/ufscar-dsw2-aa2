import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'

export function RotaProtegida() {
  const { usuario } = useAuth()
  const local = useLocation()
  // replace não deixa a rota protegida no histórico; state leva a URL de origem para o Login voltar a ela depois
  return usuario ? <Outlet /> : <Navigate to="/" replace state={{ destino: local.pathname + local.search }} />
}

export function RotaPublica() {
  const { usuario } = useAuth()
  // Quem já está logado não vê login nem cadastro: vai direto para a busca
  return usuario ? <Navigate to="/busca" replace /> : <Outlet />
}

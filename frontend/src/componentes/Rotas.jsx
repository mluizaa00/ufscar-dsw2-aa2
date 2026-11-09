import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'

export function RotaProtegida() {
  const { usuario } = useAuth()
  const local = useLocation()
  return usuario ? <Outlet /> : <Navigate to="/" replace state={{ destino: local.pathname + local.search }} />
}

export function RotaPublica() {
  const { usuario } = useAuth()
  return usuario ? <Navigate to="/busca" replace /> : <Outlet />
}

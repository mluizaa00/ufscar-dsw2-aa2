import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contextos/AuthContext'

export function RotaProtegida() {
  const { usuario, saiu } = useAuth()
  const local = useLocation()
  if (usuario) return <Outlet />
  // replace não deixa a rota protegida no histórico; state guarda a URL de origem, exceto quando a pessoa clicou em sair
  return <Navigate to="/" replace state={saiu ? null : { destino: local.pathname + local.search }} />
}

export function RotaPublica() {
  const { usuario } = useAuth()
  const { state } = useLocation()
  // Só o guarda redireciona depois do login: o React Router navega em transição, e um navigate na página perdia a corrida para este Navigate
  return usuario ? <Navigate to={state?.destino ?? '/busca'} replace /> : <Outlet />
}

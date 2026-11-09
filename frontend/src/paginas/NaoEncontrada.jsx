import { Link } from 'react-router-dom'

export default function NaoEncontrada() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center">
        <p className="text-7xl">🐕‍🦺</p>
        <h1 className="text-2xl font-extrabold mt-4">Página não encontrada</h1>
        <p className="text-gray-500 mt-1">Parece que essa página fugiu para passear.</p>
        <Link to="/" className="botao-primario inline-block mt-6">Voltar ao início</Link>
      </div>
    </main>
  )
}

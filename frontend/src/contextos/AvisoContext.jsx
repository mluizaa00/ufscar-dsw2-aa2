import { createContext, useCallback, useContext, useRef, useState } from 'react'

const AvisoContext = createContext(null)

export function AvisoProvider({ children }) {
  const [aviso, setAviso] = useState(null)
  // useRef guarda o id do timeout entre renders sem causar re-render quando muda
  const temporizador = useRef(null)

  const avisar = useCallback((texto, tipo = 'sucesso') => {
    // Cancela o timeout do aviso anterior para ele não apagar o aviso novo antes da hora
    clearTimeout(temporizador.current)
    setAviso({ texto, tipo, id: Date.now() })
    temporizador.current = setTimeout(() => setAviso(null), 3500)
  }, [])

  return (
    // O value é só a função estável: quem apenas avisa não re-renderiza quando o aviso aparece ou some
    <AvisoContext.Provider value={avisar}>
      {children}
      {/* key nova a cada aviso: o React troca o elemento inteiro e o leitor de tela anuncia de novo */}
      {aviso && (
        <div
          key={aviso.id}
          role="status"
          className={`fixed z-50 left-4 right-4 bottom-20 md:bottom-6 md:left-auto md:right-6 md:max-w-sm px-5 py-4 rounded-2xl shadow-lg font-semibold text-white ${
            aviso.tipo === 'erro' ? 'bg-perigo' : 'bg-primaria-escura'
          }`}
        >
          {aviso.tipo === 'erro' ? '⚠️ ' : '✅ '}
          {aviso.texto}
        </div>
      )}
    </AvisoContext.Provider>
  )
}

export const useAviso = () => useContext(AvisoContext)

import { createContext, useCallback, useContext, useRef, useState } from 'react'

const AvisoContext = createContext(null)

export function AvisoProvider({ children }) {
  const [aviso, setAviso] = useState(null)
  const temporizador = useRef(null)

  const avisar = useCallback((texto, tipo = 'sucesso') => {
    clearTimeout(temporizador.current)
    setAviso({ texto, tipo, id: Date.now() })
    temporizador.current = setTimeout(() => setAviso(null), 3500)
  }, [])

  return (
    <AvisoContext.Provider value={avisar}>
      {children}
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

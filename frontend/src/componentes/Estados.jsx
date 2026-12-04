export function Carregando({ texto = 'Carregando...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-500" role="status">
      <span className="text-4xl animate-bounce">🐾</span>
      <p className="mt-3 font-semibold">{texto}</p>
    </div>
  )
}

// role="alert" faz o leitor de tela anunciar a mensagem assim que ela aparece
export function MensagemErro({ erro, aoTentarDeNovo }) {
  return (
    <div className="cartao p-6 text-center max-w-md mx-auto my-10" role="alert">
      <p className="text-4xl">😿</p>
      <p className="font-extrabold text-lg mt-2">Algo deu errado</p>
      <p className="text-gray-500 mt-1">{erro?.message ?? 'Erro inesperado.'}</p>
      {aoTentarDeNovo && (
        <button onClick={aoTentarDeNovo} className="botao-secundario mt-4">
          Tentar de novo
        </button>
      )}
    </div>
  )
}

// children é o que for escrito entre <Vazio> e </Vazio>
export function Vazio({ emoji, titulo, texto, children }) {
  return (
    <div className="cartao p-8 text-center">
      <p className="text-5xl">{emoji}</p>
      <p className="font-extrabold text-lg mt-3">{titulo}</p>
      {/* && só renderiza o <p> se texto for truthy (cuidado: com o número 0 o React mostraria "0") */}
      {texto && <p className="text-gray-500 mt-1">{texto}</p>}
      {children}
    </div>
  )
}

export function ErroCampo({ mensagem }) {
  // Retornar null faz o componente não renderizar nada
  return mensagem ? <p className="text-sm text-perigo font-semibold mt-1">{mensagem}</p> : null
}

export function Alerta({ children }) {
  return children ? (
    <p className="bg-red-50 text-perigo font-semibold rounded-xl px-4 py-3 text-sm" role="alert">
      {children}
    </p>
  ) : null
}

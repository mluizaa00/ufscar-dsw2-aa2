import { useEffect } from 'react'

export default function Modal({ titulo, aoFechar, children }) {
  useEffect(() => {
    const aoTeclar = (evento) => evento.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', aoTeclar)
    // Trava a rolagem da página que fica atrás do modal
    document.body.style.overflow = 'hidden'
    // Cleanup: roda quando o modal desmonta (ou antes de refazer o efeito), tira o listener e devolve a rolagem
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = ''
    }
  // Se o pai passar uma arrow function nova a cada render, o efeito é refeito a cada render (não quebra, só repete)
  }, [aoFechar])

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4" onClick={aoFechar}>
      {/* O stopPropagation desta caixa impede que um clique dentro dela suba até o fundo escuro e feche o modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(evento) => evento.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="font-extrabold text-lg">{titulo}</h2>
          <button onClick={aoFechar} aria-label="Fechar" className="text-2xl leading-none text-gray-400 hover:text-texto cursor-pointer">
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export function ModalConfirmacao({ titulo, texto, rotuloConfirmar, perigoso, processando, aoConfirmar, aoFechar }) {
  return (
    <Modal titulo={titulo} aoFechar={aoFechar}>
      <p className="text-gray-600">{texto}</p>
      <div className="grid grid-cols-2 gap-3 mt-6">
        <button onClick={aoFechar} className="botao-secundario">
          Voltar
        </button>
        <button onClick={aoConfirmar} disabled={processando} className={perigoso ? 'botao-perigo' : 'botao-primario'}>
          {processando ? 'Aguarde...' : rotuloConfirmar}
        </button>
      </div>
    </Modal>
  )
}

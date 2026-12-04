export function Estrelas({ nota }) {
  return (
    <p className="text-secundaria" aria-label={`${nota} de 5 estrelas`}>
      {'★'.repeat(nota)}
      <span className="text-gray-300">{'★'.repeat(5 - nota)}</span>
    </p>
  )
}

export function SeletorEstrelas({ valor, aoMudar }) {
  return (
    // radiogroup + role="radio" faz o leitor de tela tratar as estrelas como escolha única
    <div className="flex gap-1 text-4xl" role="radiogroup" aria-label="Nota">
      {[1, 2, 3, 4, 5].map((nota) => (
        <button
          key={nota}
          type="button"
          role="radio"
          aria-checked={valor === nota}
          aria-label={`${nota} estrela${nota > 1 ? 's' : ''}`}
          onClick={() => aoMudar(nota)}
          className={`cursor-pointer transition hover:scale-110 ${nota <= valor ? 'text-secundaria' : 'text-gray-300'}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

export function NotaResumo({ avaliacoes, mostrarTotal = true }) {
  if (!avaliacoes.total) return <span className="text-sm font-semibold text-gray-400">Novo</span>
  return (
    <span className="text-sm font-bold whitespace-nowrap">
      <span className="text-secundaria">★</span> {avaliacoes.media}
      {mostrarTotal && <span className="text-gray-400 font-semibold"> ({avaliacoes.total})</span>}
    </span>
  )
}

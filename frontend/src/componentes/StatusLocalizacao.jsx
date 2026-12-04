import { useLocalizacao } from '../contextos/LocalizacaoContext'
import { FALHAS } from '../servicos/localizacao'

const MENSAGENS = {
  buscando: { texto: 'Obtendo sua localização...', classe: 'text-gray-500' },
  ativa: { texto: 'Usando sua localização', classe: 'text-primaria' },
  // Chave computada: usa o valor da constante ('negada') como nome da propriedade
  [FALHAS.negada]: { texto: 'Localização negada, mostrando distâncias aproximadas', classe: 'text-orange-700', podeTentar: true },
  [FALHAS.indisponivel]: { texto: 'Localização indisponível, mostrando distâncias aproximadas', classe: 'text-orange-700', podeTentar: true },
  [FALHAS.tempoEsgotado]: { texto: 'Localização demorou demais, mostrando distâncias aproximadas', classe: 'text-orange-700', podeTentar: true },
  [FALHAS.semSuporte]: { texto: 'Seu navegador não informa a localização, mostrando distâncias aproximadas', classe: 'text-orange-700' },
}

export default function StatusLocalizacao() {
  const { status, localizar } = useLocalizacao()
  const mensagem = MENSAGENS[status]
  if (!mensagem) return null

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2 ${mensagem.classe}`} role="status">
      {mensagem.texto}
      {mensagem.podeTentar && (
        <button type="button" onClick={localizar} className="underline font-bold text-primaria cursor-pointer">
          Tentar de novo
        </button>
      )}
    </span>
  )
}

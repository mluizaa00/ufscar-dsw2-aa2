import { useState } from 'react'
import { MESES_EXTENSO, deIso, hoje, noitesEntre, paraIso } from '../utils/datas'

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

const montarDias = (ano, mes) => {
  const primeiro = new Date(ano, mes, 1)
  // Dia 0 do mês seguinte é o último dia deste mês, então getDate() dá quantos dias o mês tem
  const total = new Date(ano, mes + 1, 0).getDate()
  // Células vazias para o dia 1 cair na coluna certa (getDay: 0 = domingo)
  const vazios = Array.from({ length: primeiro.getDay() }, () => null)
  const dias = Array.from({ length: total }, (_, i) => paraIso(new Date(ano, mes, i + 1)))
  return [...vazios, ...dias]
}

export default function Calendario({ checkin, checkout, ocupados, aoSelecionar }) {
  const referencia = deIso(checkin || hoje())
  // O valor inicial do useState só vale na montagem: se o checkin mudar depois, o mês visível não acompanha
  const [mesVisivel, setMesVisivel] = useState({ ano: referencia.getFullYear(), mes: referencia.getMonth() })
  const dataHoje = hoje()
  const primeiroMesPermitido = deIso(dataHoje)
  const podeVoltar =
    mesVisivel.ano > primeiroMesPermitido.getFullYear() ||
    (mesVisivel.ano === primeiroMesPermitido.getFullYear() && mesVisivel.mes > primeiroMesPermitido.getMonth())

  const mudarMes = (delta) =>
    // Atualização funcional: recebe sempre o estado mais recente, seguro com cliques seguidos
    setMesVisivel(({ ano, mes }) => {
      // O Date corrige o estouro sozinho: mês 12 vira janeiro do ano seguinte
      const nova = new Date(ano, mes + delta, 1)
      return { ano: nova.getFullYear(), mes: nova.getMonth() }
    })

  // Datas ISO (AAAA-MM-DD) comparadas como string mantêm a ordem cronológica
  const indisponivel = (dia) => dia < dataHoje || ocupados.has(dia)
  const selecionado = (dia) => dia === checkin || (checkin && checkout && dia > checkin && dia <= checkout)

  const clicar = (dia) => {
    const escolhendoCheckout = checkin && !checkout && dia > checkin
    if (escolhendoCheckout && !noitesEntre(checkin, dia).some((noite) => ocupados.has(noite))) {
      aoSelecionar(checkin, dia)
      return
    }
    if (!indisponivel(dia)) aoSelecionar(dia, '')
  }

  const desabilitado = (dia) => {
    // Escolhendo o checkout, dia ocupado fica clicável: a noite do checkout não é dormida
    if (checkin && !checkout && dia > checkin) return dia < dataHoje
    return indisponivel(dia)
  }

  return (
    <div className="cartao p-4 max-w-md">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => mudarMes(-1)}
          disabled={!podeVoltar}
          aria-label="Mês anterior"
          className="w-9 h-9 rounded-full hover:bg-fundo font-bold disabled:opacity-30 cursor-pointer"
        >
          ‹
        </button>
        <p className="font-bold">
          {MESES_EXTENSO[mesVisivel.mes][0].toUpperCase()}
          {MESES_EXTENSO[mesVisivel.mes].slice(1)} de {mesVisivel.ano}
        </p>
        <button type="button" onClick={() => mudarMes(1)} aria-label="Próximo mês" className="w-9 h-9 rounded-full hover:bg-fundo font-bold cursor-pointer">
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-xs font-bold text-gray-400 mb-2">
        {DIAS_SEMANA.map((dia, i) => (
          <span key={i}>{dia}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-sm font-semibold">
        {/* key estável pela data; as células vazias não têm dado próprio e usam o índice */}
        {montarDias(mesVisivel.ano, mesVisivel.mes).map((dia, i) =>
          dia ? (
            <button
              key={dia}
              type="button"
              onClick={() => clicar(dia)}
              disabled={desabilitado(dia)}
              aria-pressed={Boolean(selecionado(dia))}
              className={`py-2 rounded-lg transition ${
                selecionado(dia)
                  ? 'bg-primaria text-white'
                  : ocupados.has(dia)
                    ? 'text-gray-300 line-through'
                    : dia < dataHoje
                      ? 'text-gray-300'
                      : 'hover:bg-primaria-clara cursor-pointer'
              } disabled:cursor-not-allowed`}
            >
              {Number(dia.slice(8))}
            </button>
          ) : (
            <span key={`vazio-${i}`} />
          ),
        )}
      </div>

      <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-primaria" /> Selecionado
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-gray-200" /> Indisponível
        </span>
      </div>
      <p className="text-xs text-gray-400 mt-2">
        {checkin && !checkout ? 'Agora escolha o dia do check-out.' : 'Clique no dia do check-in e depois no dia do check-out.'}
      </p>
    </div>
  )
}

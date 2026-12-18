import React, { useState } from 'react'
import { CalificacionTributaria } from '../types/taxRatings.types'
import { StatusBadge } from './StatusBadge'
import { formatear8Decimales } from '../utils/factorFormulas'
import { formatearFecha } from '../utils/formatters'
import { Edit2, AlertTriangle, CheckCircle, ChevronDown, ChevronRight } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

interface TaxRatingTableProps {
  calificaciones: CalificacionTributaria[]
  onEditarCalificacion: (item: CalificacionTributaria) => void
}

export const TaxRatingTable: React.FC<TaxRatingTableProps> = ({
  calificaciones,
  onEditarCalificacion,
}) => {
  const { usuario } = useAuth()
  const [filaExpandida, setFilaExpandida] = useState<number | null>(null)

  const toggleExpandir = (id: number) => {
    setFilaExpandida((prev) => (prev === id ? null : id))
  }

  if (calificaciones.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3 opacity-80" />
        <h3 className="text-base font-semibold text-white">No se encontraron calificaciones</h3>
        <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
          No hay calificaciones tributarias que coincidan con los filtros aplicados o tu corredor no tiene ajustes registrados.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-950/90 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
              <th className="py-3 px-3 w-8"></th>
              <th className="py-3 px-3">Periodo / Mercado</th>
              <th className="py-3 px-3">Instrumento / Emisor</th>
              <th className="py-3 px-3">N° de Evento</th>
              <th className="py-3 px-3">Fecha Pago</th>
              <th className="py-3 px-3">Origen</th>
              <th className="py-3 px-3 text-right">Factor 08</th>
              <th className="py-3 px-3 text-right">Factor 09</th>
              <th className="py-3 px-3 text-right">Factor 10</th>
              <th className="py-3 px-3 text-right">Factor 11</th>
              <th className="py-3 px-3 text-right">Suma F8-16 (Regla SII)</th>
              <th className="py-3 px-3 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {calificaciones.map((item) => {
              const estaExpandida = filaExpandida === item.id_calificacion
              const esSumaValida = item.suma_factores_8_16 <= 1.00000000

              return (
                <React.Fragment key={item.id_calificacion}>
                  <tr
                    className={`hover:bg-slate-800/60 transition cursor-pointer ${
                      item.es_local ? 'bg-amber-950/10' : ''
                    }`}
                    onClick={() => toggleExpandir(item.id_calificacion)}
                  >
                    <td className="py-3 px-3 text-slate-400">
                      {estaExpandida ? (
                        <ChevronDown className="w-4 h-4 text-cyan-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </td>

                    {/* Periodo y Mercado */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-semibold text-white">{item.ejercicio_comercial}</div>
                      <span className="text-[10px] text-cyan-400 font-mono bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/60">
                        {item.mercado}
                      </span>
                    </td>

                    {/* Instrumento y Razón Social */}
                    <td className="py-3 px-3">
                      <div className="font-bold text-white text-sm">{item.instrumento}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-xs">
                        {item.razon_social_emisor || 'Emisor bursátil registrado'}
                      </div>
                    </td>

                    {/* Secuencia Evento */}
                    <td className="py-3 px-3 font-mono text-slate-300">#{item.secuencia_evento}</td>

                    {/* Fecha de Pago */}
                    <td className="py-3 px-3 whitespace-nowrap text-slate-300">
                      {formatearFecha(item.fecha_pago)}
                    </td>

                    {/* Origen (Oficial nuam vs Local) */}
                    <td className="py-3 px-3">
                      <StatusBadge esLocal={item.es_local} idCorredor={item.id_corredor_propietario} />
                    </td>

                    {/* Factores Críticos (8 al 11) */}
                    <td className="py-3 px-3 text-right font-mono text-slate-200">
                      {formatear8Decimales(item.factor_08)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-200">
                      {formatear8Decimales(item.factor_09)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-200">
                      {formatear8Decimales(item.factor_10)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-200">
                      {formatear8Decimales(item.factor_11)}
                    </td>

                    {/* Suma Factores 8 a 16 */}
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center space-x-1 font-mono font-bold">
                        <span className={esSumaValida ? 'text-emerald-400' : 'text-rose-400'}>
                          {formatear8Decimales(item.suma_factores_8_16)}
                        </span>
                        {esSumaValida ? (
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                        )}
                      </div>
                    </td>

                    {/* Acciones */}
                    <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      {usuario.rol !== 'AUDITOR' && (
                        <button
                          onClick={() => onEditarCalificacion(item)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-slate-300 hover:text-white transition"
                          title="Ajustar o Editar Factores"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>

                  {/* Fila Expandida con los 29 Factores Proporcionales */}
                  {estaExpandida && (
                    <tr className="bg-slate-950/95 border-b border-slate-800">
                      <td colSpan={12} className="p-4">
                        <div className="text-xs font-semibold text-cyan-400 mb-2 uppercase tracking-wider flex items-center justify-between">
                          <span>Desglose Completo de los 29 Factores Proporcionales (SII)</span>
                          <span className="text-[10px] text-slate-400 normal-case font-mono">
                            Última actualización: {new Date(item.ultima_actualizacion).toLocaleString()}
                          </span>
                        </div>

                        {item.observaciones && (
                          <p className="text-xs text-slate-400 mb-3 italic">
                            Observaciones: "{item.observaciones}"
                          </p>
                        )}

                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                          {Array.from({ length: 30 }, (_, idx) => {
                            const num = idx + 8
                            const key = `factor_${num.toString().padStart(2, '0')}` as keyof CalificacionTributaria
                            const valor = Number(item[key]) || 0
                            const esCritico = num >= 8 && num <= 16

                            return (
                              <div
                                key={num}
                                className={`p-2 rounded border ${
                                  esCritico
                                    ? 'bg-slate-900 border-cyan-900/60'
                                    : 'bg-slate-900/50 border-slate-800'
                                }`}
                              >
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className={esCritico ? 'text-cyan-400 font-semibold' : 'text-slate-400'}>
                                    F-{num}
                                  </span>
                                  {esCritico && (
                                    <span className="text-[8px] bg-cyan-950 text-cyan-300 px-1 rounded">SII</span>
                                  )}
                                </div>
                                <div className="font-mono text-xs text-white font-medium mt-1">
                                  {formatear8Decimales(valor)}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

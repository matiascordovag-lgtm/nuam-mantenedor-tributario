import React, { useState, useEffect } from 'react'
import { CalificacionTributaria, CalificacionInsert, MercadoType } from '../types/taxRatings.types'
import { useFactorCalculator } from '../hooks/useFactorCalculator'
import { useAuth } from '../hooks/useAuth'
import { NOMBRES_FACTORES, formatear8Decimales } from '../utils/factorFormulas'
import { X, Check, AlertOctagon, Calculator, Info, Sparkles } from 'lucide-react'

interface FactorEditorModalProps {
  calificacionParaEditar: CalificacionTributaria | null
  siguienteSecuencia?: number
  onCerrar: () => void
  onGuardar: (datos: CalificacionInsert) => Promise<{ exito: boolean; mensaje: string }>
}

export const FactorEditorModal: React.FC<FactorEditorModalProps> = ({
  calificacionParaEditar,
  siguienteSecuencia = 10005,
  onCerrar,
  onGuardar,
}) => {
  const { usuario } = useAuth()
  const esNuevo = !calificacionParaEditar

  // Datos de cabecera
  const [ejercicioComercial, setEjercicioComercial] = useState<number>(
    calificacionParaEditar?.ejercicio_comercial || 2026
  )
  const [mercado, setMercado] = useState<MercadoType>(
    calificacionParaEditar?.mercado || 'ACCIONES'
  )
  const [instrumento, setInstrumento] = useState<string>(
    calificacionParaEditar?.instrumento || ''
  )
  const [razonSocial, setRazonSocial] = useState<string>(
    calificacionParaEditar?.razon_social_emisor || ''
  )
  // Secuencia correlativa automática basada en la anterior
  const [secuenciaEvento, setSecuenciaEvento] = useState<number>(() => {
    if (calificacionParaEditar?.secuencia_evento) {
      return Number(calificacionParaEditar.secuencia_evento)
    }
    return siguienteSecuencia
  })
  const [fechaPago, setFechaPago] = useState<string>(
    calificacionParaEditar?.fecha_pago || new Date().toISOString().split('T')[0]
  )
  const [observaciones, setObservaciones] = useState<string>(
    calificacionParaEditar?.observaciones || ''
  )

  useEffect(() => {
    if (esNuevo && siguienteSecuencia) {
      setSecuenciaEvento(siguienteSecuencia)
    }
  }, [esNuevo, siguienteSecuencia])

  // Modo de ingreso: Manual de Factores vs Cálculo desde Montos
  const [modoIngreso, setModoIngreso] = useState<'FACTORES' | 'MONTOS'>('FACTORES')
  const [montoTotalDividendo, setMontoTotalDividendo] = useState<number>(10000000)
  const [montosAuxiliares, setMontosAuxiliares] = useState<Record<number, number>>({
    8: 4500000,
    9: 2500000,
    10: 1000000,
    11: 500000,
  })

  // Hook del motor matemático
  const {
    factores,
    actualizarFactor,
    sumaCritica,
    estadoValidacionSII,
    calcularDesdeMontos,
  } = useFactorCalculator(calificacionParaEditar as any)

  const [guardando, setGuardando] = useState<boolean>(false)
  const [mensajeError, setMensajeError] = useState<string | null>(null)

  const manejarCalcularDesdeMontos = () => {
    calcularDesdeMontos(montoTotalDividendo, montosAuxiliares)
  }

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault()
    setMensajeError(null)

    if (!instrumento.trim()) {
      setMensajeError('El némesis / ticker del instrumento es obligatorio.')
      return
    }

    if (!estadoValidacionSII.esValido) {
      setMensajeError(estadoValidacionSII.mensaje)
      return
    }

    setGuardando(true)
    try {
      const payload: CalificacionInsert = {
        // Si estamos editando un ajuste propio, conservamos su id
        ...(calificacionParaEditar?.id_calificacion && (calificacionParaEditar.es_local || usuario.rol === 'ADMIN_NUAM')
          ? { id_calificacion: calificacionParaEditar.id_calificacion }
          : {}),
        ejercicio_comercial: ejercicioComercial,
        mercado,
        instrumento: instrumento.toUpperCase().trim(),
        razon_social_emisor: razonSocial.trim() || null,
        secuencia_evento: secuenciaEvento,
        fecha_pago: fechaPago,
        observaciones: observaciones.trim() || (usuario.rol === 'ADMIN_NUAM' ? 'Calificación Oficial Bolsa' : 'Ajuste Local Corredora'),
        ...factores,
      }

      const res = await onGuardar(payload)
      if (res.exito) {
        onCerrar()
      } else {
        setMensajeError(res.mensaje)
      }
    } catch (err: any) {
      setMensajeError(err.message || 'Error al persistir')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Cabecera del Modal */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <span>{esNuevo ? 'Nuevo Registro de Calificación' : 'Ajustar Calificación Tributaria'}</span>
              <span className="text-xs bg-cyan-950 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded font-mono">
                {usuario.rol === 'ADMIN_NUAM' ? 'Oficial nuam' : `Ajuste Local (${usuario.corredor?.nombre_corredor.split(' ')[0]})`}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Cálculo con precisión matemática a 8 decimales y validación en tiempo real de la regla del SII.
            </p>
          </div>
          <button
            onClick={onCerrar}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo con Scroll */}
        <form onSubmit={manejarEnvio} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Alerta de Error */}
          {mensajeError && (
            <div className="bg-rose-950/70 border border-rose-800 text-rose-200 text-xs p-3 rounded-lg flex items-start space-x-2">
              <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{mensajeError}</span>
            </div>
          )}

          {/* Datos del Instrumento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Periodo Comercial</label>
              <input
                type="number"
                value={ejercicioComercial}
                onChange={(e) => setEjercicioComercial(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Mercado</label>
              <select
                value={mercado}
                onChange={(e) => setMercado(e.target.value as MercadoType)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="ACCIONES">Acciones</option>
                <option value="CFI">Cuotas Fondos Inversión (CFI)</option>
                <option value="FM">Fondos Mutuos (FM)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Instrumento / Código Bursátil</label>
              <input
                type="text"
                value={instrumento}
                onChange={(e) => setInstrumento(e.target.value)}
                placeholder="ej. LTM, CHILE, SQM-B"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white uppercase focus:outline-none focus:border-cyan-500 font-bold tracking-wider"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-300">N° de Evento</label>
                {esNuevo && (
                  <span className="text-[10px] text-cyan-400 font-mono flex items-center space-x-0.5" title="Secuencia correlativa automática calculada a partir de la anterior">
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>Auto +1</span>
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={secuenciaEvento}
                  onChange={(e) => setSecuenciaEvento(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Razón Social Emisor</label>
              <input
                type="text"
                value={razonSocial}
                onChange={(e) => setRazonSocial(e.target.value)}
                placeholder="ej. Banco de Chile S.A."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Fecha de Pago</label>
              <input
                type="date"
                value={fechaPago}
                onChange={(e) => setFechaPago(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                required
              />
            </div>
          </div>

          {/* BARRA DE MONITOREO DE LA REGLA SII: SUMA DE FACTORES 8 AL 16 */}
          <div
            className={`p-4 rounded-xl border transition-all ${
              estadoValidacionSII.esValido
                ? 'bg-slate-950 border-cyan-900/60'
                : 'bg-rose-950/40 border-rose-800'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Info className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-semibold text-white uppercase tracking-wider">
                  Regla de Negocio SII: Suma Factores 8 al 16
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono text-slate-400">Total: </span>
                <span
                  className={`font-mono text-base font-bold ${
                    estadoValidacionSII.esValido ? 'text-cyan-400' : 'text-rose-400'
                  }`}
                >
                  {formatear8Decimales(sumaCritica)}
                </span>
                <span className="text-xs font-mono text-slate-400"> / 1.00000000</span>
              </div>
            </div>

            {/* Barra de Progreso Visual */}
            <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
              <div
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  sumaCritica < 0 || sumaCritica > 1.0
                    ? 'bg-rose-500'
                    : sumaCritica >= 0.99999999
                    ? 'bg-emerald-500'
                    : 'bg-cyan-500'
                }`}
                style={{ width: `${Math.max(0, Math.min(sumaCritica * 100, 100))}%` }}
              ></div>
            </div>

            <p
              className={`text-[11px] mt-2 font-medium ${
                estadoValidacionSII.esValido ? 'text-slate-300' : 'text-rose-400'
              }`}
            >
              {estadoValidacionSII.mensaje}
            </p>
          </div>

          {/* Pestañas de Modo: Factores Directos vs Asistente de Conversión */}
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-2">
            <button
              type="button"
              onClick={() => setModoIngreso('FACTORES')}
              className={`text-xs font-semibold pb-1 border-b-2 transition ${
                modoIngreso === 'FACTORES'
                  ? 'border-cyan-500 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Edición Directa de los 29 Factores
            </button>
            <button
              type="button"
              onClick={() => setModoIngreso('MONTOS')}
              className={`text-xs font-semibold pb-1 border-b-2 flex items-center space-x-1 transition ${
                modoIngreso === 'MONTOS'
                  ? 'border-cyan-500 text-cyan-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Calcular desde Montos Monetarios ($)</span>
            </button>
          </div>

          {/* Asistente de Cálculo desde Montos Monetarios */}
          {modoIngreso === 'MONTOS' && (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white">Conversión de Dividendos a Factores Proporcionales</h4>
                  <p className="text-[11px] text-slate-400">
                    Ingresa el dividendo total y los montos por concepto tributario. El motor calculará automáticamente la proporción con 8 decimales.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={manejarCalcularDesdeMontos}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow transition"
                >
                  Aplicar Cálculo
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Monto Total Dividendo ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={montoTotalDividendo}
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault()
                    }}
                    onChange={(e) => setMontoTotalDividendo(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Monto Afecto IGC con Crédito ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={montosAuxiliares[8] || 0}
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault()
                    }}
                    onChange={(e) => setMontosAuxiliares({ ...montosAuxiliares, 8: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Monto Afecto IGC sin Crédito ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={montosAuxiliares[9] || 0}
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault()
                    }}
                    onChange={(e) => setMontosAuxiliares({ ...montosAuxiliares, 9: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Monto Rentas Exentas ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={montosAuxiliares[10] || 0}
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault()
                    }}
                    onChange={(e) => setMontosAuxiliares({ ...montosAuxiliares, 10: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Grilla de Inputs para los 29 Factores */}
          <div>
            <h4 className="text-xs font-bold text-slate-300 mb-3 uppercase tracking-wider">
              Factores Tributarios (8 al 37)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {Array.from({ length: 30 }, (_, idx) => {
                const num = idx + 8
                const key = `factor_${num.toString().padStart(2, '0')}`
                const valor = factores[key] !== undefined ? factores[key] : 0
                const esCritico = num >= 8 && num <= 16
                const info = NOMBRES_FACTORES[num]

                return (
                  <div
                    key={num}
                    className={`p-2.5 rounded-lg border ${
                      esCritico
                        ? 'bg-slate-950 border-cyan-900/60'
                        : 'bg-slate-950/60 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-xs font-semibold ${esCritico ? 'text-cyan-400' : 'text-slate-300'}`}>
                        Factor {num}
                      </span>
                      {esCritico && (
                        <span className="text-[9px] bg-cyan-950 text-cyan-300 border border-cyan-800 px-1 rounded">
                          Suma SII
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mb-1.5" title={info?.desc}>
                      {info?.desc || info?.nombre}
                    </div>
                    <input
                      type="number"
                      step="0.00000001"
                      min="0"
                      max="1"
                      value={valor}
                      onKeyDown={(e) => {
                        if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault()
                      }}
                      onChange={(e) => actualizarFactor(num, Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono text-right focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                )
              })}
            </div>
          </div>
        </form>

        {/* Pie del Modal con Botones */}
        <div className="px-6 py-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onCerrar}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition"
          >
            Cancelar
          </button>

          <button
            onClick={manejarEnvio}
            disabled={!estadoValidacionSII.esValido || guardando}
            className={`px-5 py-2 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition ${
              estadoValidacionSII.esValido && !guardando
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-600/30'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>{guardando ? 'Persistiendo...' : esNuevo ? 'Guardar Calificación' : 'Guardar Ajuste'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

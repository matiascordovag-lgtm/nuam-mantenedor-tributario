import React, { useState } from 'react'
import { RegistroAuditoria } from '../types/taxRatings.types'
import { useAuth } from '../hooks/useAuth'
import { X, ShieldCheck, History, Eye, Lock } from 'lucide-react'

interface AuditTrailModalProps {
  auditorias: RegistroAuditoria[]
  onCerrar: () => void
}

export const AuditTrailModal: React.FC<AuditTrailModalProps> = ({
  auditorias,
  onCerrar,
}) => {
  const { usuario, modoOperacion } = useAuth()
  const [registroSeleccionado, setRegistroSeleccionado] = useState<RegistroAuditoria | null>(null)
  const accesoRestringidoCorredor = modoOperacion === 'SUPABASE_CLOUD' && usuario?.rol === 'CORREDOR'

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl flex flex-col shadow-2xl overflow-hidden max-h-[90vh]">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-bold text-white">Bitácora Inalterable de Auditoría</h2>
              <p className="text-xs text-slate-400">
                Cumplimiento de Decreto N° 7 y Ley N° 21.663. Registros inmutables con trazabilidad de autor, llave y cambios.
              </p>
            </div>
          </div>
          <button onClick={onCerrar} className="p-1 text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 overflow-y-auto space-y-4">
          {accesoRestringidoCorredor ? (
            <div className="bg-slate-950 border border-amber-800/70 rounded-xl p-6 text-center space-y-2">
              <Lock className="w-8 h-8 text-amber-400 mx-auto" />
              <h3 className="text-sm font-bold text-white">Acceso Restringido por Seguridad (Decreto N° 7)</h3>
              <p className="text-xs text-slate-400 max-w-lg mx-auto">
                Tu cuenta tiene perfil de <strong className="text-cyan-400">Corredora</strong>. Por normativa de seguridad, solo los perfiles <strong className="text-emerald-400">Auditor Tributario</strong> y <strong className="text-cyan-400">Administrador</strong> pueden revisar el historial completo de auditoría.
              </p>
            </div>
          ) : auditorias.length === 0 ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">
              No hay eventos registrados en la bitácora todavía. Realiza una inserción o edición para activar el trigger inalterable de PostgreSQL.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <th className="py-2.5 px-3">Fecha / Hora UTC</th>
                  <th className="py-2.5 px-3">Acción</th>
                  <th className="py-2.5 px-3">Llave de Negocio</th>
                  <th className="py-2.5 px-3">Usuario Ejecutor</th>
                  <th className="py-2.5 px-3">IP Origen</th>
                  <th className="py-2.5 px-3 text-center">Ver Cambios</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {auditorias.map((item) => (
                  <tr key={item.id_auditoria} className="hover:bg-slate-800/50 transition">
                    <td className="py-2.5 px-3 font-mono text-slate-300">
                      {new Date(item.fecha_evento).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          item.accion === 'INSERT'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : item.accion === 'UPDATE'
                            ? 'bg-amber-950 text-amber-400 border border-amber-800'
                            : 'bg-rose-950 text-rose-400 border border-rose-800'
                        }`}
                      >
                        {item.accion}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-white">
                      {item.llave_negocio}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 font-mono text-[11px]">
                      {item.usuario_id || 'Trigger DB (PostgreSQL)'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-400 text-[11px]">
                      {item.direccion_ip || '127.0.0.1'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => setRegistroSeleccionado(item)}
                        className="p-1 rounded bg-slate-800 hover:bg-cyan-600 text-slate-300 hover:text-white transition"
                        title="Ver detalle de cambios"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}

          {/* Modal / Panel de Inspección de Cambios JSONB */}
          {registroSeleccionado && (
            <div className="bg-slate-950 border border-cyan-900/60 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center space-x-2">
                  <History className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold text-white">
                    Inspección Transaccional: {registroSeleccionado.llave_negocio}
                  </span>
                </div>
                <button
                  onClick={() => setRegistroSeleccionado(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Cerrar Inspección
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Valores Anteriores */}
                <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                  <div className="text-[11px] font-semibold text-rose-400 mb-1 flex items-center space-x-1">
                    <span>Estado Previo (Valores Anteriores)</span>
                  </div>
                  <pre className="text-[10px] text-slate-300 font-mono overflow-x-auto max-h-48 p-2 bg-slate-950 rounded">
                    {registroSeleccionado.valores_anteriores
                      ? JSON.stringify(registroSeleccionado.valores_anteriores, null, 2)
                      : '// Registro nuevo (no existía estado previo)'}
                  </pre>
                </div>

                {/* Valores Nuevos */}
                <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                  <div className="text-[11px] font-semibold text-emerald-400 mb-1 flex items-center space-x-1">
                    <span>Estado Persistido (Valores Nuevos)</span>
                  </div>
                  <pre className="text-[10px] text-slate-300 font-mono overflow-x-auto max-h-48 p-2 bg-slate-950 rounded">
                    {registroSeleccionado.valores_nuevos
                      ? JSON.stringify(registroSeleccionado.valores_nuevos, null, 2)
                      : '// Registro eliminado'}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pie */}
        <div className="px-6 py-4 bg-slate-950/80 border-t border-slate-800 flex justify-end">
          <button
            onClick={onCerrar}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-lg transition"
          >
            Cerrar Bitácora
          </button>
        </div>
      </div>
    </div>
  )
}

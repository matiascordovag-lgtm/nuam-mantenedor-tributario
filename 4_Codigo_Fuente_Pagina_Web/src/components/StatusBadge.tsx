import React from 'react'

interface StatusBadgeProps {
  esLocal: boolean
  idCorredor?: number | null
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ esLocal, idCorredor }) => {
  if (!esLocal) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-950 text-blue-300 border border-blue-800">
        <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-blue-400"></span>
        Oficial nuam
      </span>
    )
  }

  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-950 text-amber-300 border border-amber-800">
      <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-amber-400"></span>
      Ajuste Local
    </span>
  )
}

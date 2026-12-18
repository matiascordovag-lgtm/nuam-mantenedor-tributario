export function formatearMoneda(monto: number, moneda: 'CLP' | 'USD' = 'CLP'): string {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0
  }).format(monto)
}

export function formatearRUT(rut: string): string {
  if (!rut) return ''
  const limpio = rut.replace(/[^0-9kK]/g, '')
  if (limpio.length < 2) return limpio
  const cuerpo = limpio.slice(0, -1)
  const dv = limpio.slice(-1).toUpperCase()
  return `${new Intl.NumberFormat('es-CL').format(Number(cuerpo))}-${dv}`
}

export function formatearFecha(fechaStr: string): string {
  if (!fechaStr) return ''
  try {
    const [year, month, day] = fechaStr.split('-')
    return `${day}/${month}/${year}`
  } catch {
    return fechaStr
  }
}

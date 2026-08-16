export function severityColor(s: number) {
  if (s < 40) return '#16a34a'
  if (s < 65) return '#ca8a04'
  return '#dc2626'
}

export function goodColor(v: number) {
  if (v >= 65) return '#16a34a'
  if (v >= 40) return '#ca8a04'
  return '#dc2626'
}
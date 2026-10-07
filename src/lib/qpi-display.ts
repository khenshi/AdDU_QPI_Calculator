export function formatQpi(value: number): string {
  if (value < 0.01) return '0.00'
  const [whole, fraction = ''] = String(value).split('.')
  return `${whole}.${fraction.slice(0, 2).padEnd(2, '0')}`
}

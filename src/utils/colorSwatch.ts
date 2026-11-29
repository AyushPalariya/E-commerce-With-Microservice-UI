const COLOR_MAP: Record<string, string> = {
  black: '#1a1d26',
  white: '#f4f6fb',
  ivory: '#f5efe0',
  cream: '#f0e4cc',
  silver: '#c8d0dc',
  grey: '#7c8599',
  gray: '#7c8599',
  charcoal: '#2e3444',
  navy: '#182b52',
  'navy blue': '#192f5d',
  'light blue': '#5ec8f2',
  blue: '#2c6bed',
  cyan: '#2ee6d6',
  'cyan teal': '#2ee6d6',
  teal: '#1db5a6',
  emerald: '#16b37d',
  green: '#22a669',
  olive: '#6b7b3e',
  gold: '#f5c451',
  'champagne gold': '#f5c451',
  amber: '#e89b3c',
  bronze: '#b87643',
  copper: '#c97149',
  coral: '#ff5e7e',
  'coral rose': '#ff5e7e',
  rose: '#f46b8a',
  pink: '#ec6ea8',
  red: '#e5484d',
  maroon: '#7a2033',
  purple: '#8e63f6',
  violet: '#7c5cff',
  brown: '#7a4f34',
  tan: '#c69a72',
  beige: '#d8c3a5',
}

export function resolveSwatchHex(name?: string): string {
  if (!name) return '#f5c451'
  const key = name.trim().toLowerCase()
  if (COLOR_MAP[key]) return COLOR_MAP[key]
  for (const [k, v] of Object.entries(COLOR_MAP)) {
    if (key.includes(k)) return v
  }
  return '#f5c451'
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

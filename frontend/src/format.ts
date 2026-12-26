// Amounts arrive as strings to stay exact. They become numbers only for display.
export function money(amount: string | null | undefined, currency: string): string {
  if (amount == null) return '–'
  return new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(amount))
}

export function compactMoney(amount: string, currency: string): string {
  return new Intl.NumberFormat('en', { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1, trailingZeroDisplay: 'stripIfInteger' }).format(Number(amount))
}

export const count = (value: number) => new Intl.NumberFormat('en').format(value)

export function date(value: string): string {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value))
}

// In the viewer's own time zone.
export function dateTime(value: string): string {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(value))
}

// "full_time" -> "Full time"
export function label(value: string): string {
  const words = value.replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

import type { AuditDetails } from './api/types'
import { count, date, label, money } from './format'

const plain = (value: string) => value.replace(/\.0$/, '')
const people = (n: number) => `${count(n)} ${n === 1 ? 'person' : 'people'}`

function scope(filters: Record<string, string> = {}): string {
  const parts = Object.entries(filters).map(([name, value]) => `${label(name).toLowerCase()} ${value}`)
  return parts.length ? `, for ${parts.join(', ')}` : ', with no filters'
}

// One field of an employee as people read it.
export function fieldText(field: string, value: string | null, currency?: string): string {
  if (value === null || value === '') return 'Empty'
  if (field === 'salary') return currency ? money(value, currency) : plain(value)
  if (field === 'hired_on') return date(value)
  return ['status', 'employment_type'].includes(field) ? label(value) : value
}

// Says in words what an audit entry holds.
export function auditText(action: string, details: AuditDetails): string {
  switch (action) {
    case 'employee_added':
    case 'employee_updated':
    case 'employee_deleted':
      return [details.code, details.file && `From ${details.file}`, details.reason && `Reason: ${details.reason}`].filter(Boolean).join('. ')
    case 'pay_raised':
      return `${plain(details.percent ?? '')}% for ${people(details.headcount ?? 0)}${scope(details.filters)}. Reason: ${details.reason}`
    case 'employees_uploaded':
      return `${details.file}: ${count(details.added ?? 0)} added, ${count(details.updated ?? 0)} updated, ${count(details.salary_changes ?? 0)} with a new salary`
    case 'employees_exported':
      return `${people(details.headcount ?? 0)}${scope(details.filters)}`
    case 'bank_account_added':
      return `${details.bank} •••• ${details.last_four}`
    default:
      return ''
  }
}

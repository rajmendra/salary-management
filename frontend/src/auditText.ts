import type { AuditDetails } from './api/types'
import { count, label, money } from './format'

const plain = (value: string | null) => (value === null || value === '' ? 'empty' : value.replace(/\.0$/, ''))
const people = (n: number) => `${count(n)} ${n === 1 ? 'person' : 'people'}`

function scope(filters: Record<string, string> = {}): string {
  const parts = Object.entries(filters).map(([name, value]) => `${label(name).toLowerCase()} ${value}`)
  return parts.length ? `, for ${parts.join(', ')}` : ', with no filters'
}

// Says in words what an audit entry holds.
export function auditText(action: string, details: AuditDetails): string {
  switch (action) {
    case 'employee_added':
      return `Salary ${money(details.salary, details.currency ?? 'USD')}`
    case 'employee_updated':
      return Object.entries(details.changes ?? {}).map(([field, [from, to]]) => `${label(field)}: ${plain(from)} to ${plain(to)}`).join('; ')
    case 'employee_deleted':
      return details.code ?? ''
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

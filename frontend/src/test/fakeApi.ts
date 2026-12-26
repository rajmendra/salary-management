import { vi } from 'vitest'

type Reply = { status?: number; body?: unknown }
type Handler = (request: { url: URL; body: unknown }) => Reply

export const REFERENCE = {
  countries: [
    { id: 1, name: 'India', code: 'IN', currency_code: 'INR' },
    { id: 2, name: 'United States', code: 'US', currency_code: 'USD' },
  ],
  departments: [{ id: 1, name: 'Engineering' }],
  job_titles: [{ id: 1, name: 'Software Engineer' }, { id: 2, name: 'Data Analyst' }],
  employment_types: ['full_time', 'part_time'],
  statuses: ['active', 'inactive'],
}

export const EMPLOYEE = {
  id: 7, employee_code: 'EMP000007', full_name: 'Asha Rao', email: 'asha@example.com', employment_type: 'full_time', status: 'active',
  hired_on: '2024-03-01', salary: '1200000.0', monthly_salary: '100000.0', currency: 'INR',
  country: { id: 1, name: 'India' }, department: { id: 1, name: 'Engineering' }, job_title: { id: 1, name: 'Software Engineer' },
  salary_changes: [
    { id: 1, old_salary: '1000000.0', new_salary: '1200000.0', old_currency: 'INR', new_currency: 'INR', reason: 'Promotion', created_at: '2025-04-01T12:00:00Z', changed_by: 'Demo HR' },
  ],
}

const DEFAULTS: Record<string, Handler> = {
  'GET /session': () => ({ body: { user: { name: 'Demo HR', email: 'hr@example.com' } } }),
  'GET /reference_data': () => ({ body: REFERENCE }),
  'GET /employees': () => ({ body: { employees: [EMPLOYEE], meta: { total: 1, page: 1, per_page: 25 } } }),
  'GET /employees/7': () => ({ body: { employee: EMPLOYEE } }),
  'GET /employees/7/bank_accounts': () => ({ body: { bank_accounts: [] } }),
}

// Replaces the network. Returns the list of requests made, so tests can check what was sent.
export function fakeApi(handlers: Record<string, Handler> = {}) {
  const routes = { ...DEFAULTS, ...handlers }
  const requests: { route: string; url: URL; body: unknown }[] = []

  vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
    const url = new URL(path, 'http://test')
    const route = `${init.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body
    requests.push({ route, url, body })
    const { status = 200, body: reply } = routes[route]?.({ url, body }) ?? { status: 404, body: { error: `No fake for ${route}` } }
    return new Response(status === 204 ? null : JSON.stringify(reply), { status })
  })
  return { requests, sent: (route: string) => requests.filter((request) => request.route === route) }
}

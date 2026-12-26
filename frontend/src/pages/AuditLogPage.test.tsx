import { screen, waitFor, within } from '@testing-library/react'
import { fakeApi } from '../test/fakeApi'
import { renderApp } from '../test/renderApp'

const event = (id: number, action: string, details: object, employee_name: string | null = null) => ({
  id, action, details, employee_name, employee_id: employee_name ? 7 : null, user_name: 'Demo HR', ip_address: '10.0.0.1', created_at: '2026-01-05T10:00:00Z',
})

const log = {
  'GET /audit_events': () => ({
    body: {
      audit_events: [
        event(3, 'pay_raised', { percent: '2.0', headcount: 9599, reason: 'Yearly review', filters: {} }),
        event(2, 'employee_updated', { changes: { salary: ['1000.0', '1200.0'], department: ['Sales', 'Data'] }, currencies: ['INR', 'USD'], reason: 'Relocated' }, 'Asha Rao'),
        event(1, 'employee_deleted', { code: 'EMP000009', currency: 'GBP', record: { salary: '58000.0', status: 'inactive', hired_on: '2024-03-01' } }, 'Ben Cole'),
      ],
      meta: { total: 3, page: 1, per_page: 50 }, users: [{ id: 4, name: 'Demo HR' }], actions: ['pay_raised', 'employee_updated'],
    },
  }),
}

test('says in words who did what', async () => {
  fakeApi(log)
  renderApp('/audit-log')
  expect(await screen.findByText('2% for 9,599 people, with no filters. Reason: Yearly review')).toBeInTheDocument()
})

test('links to the employee unless they were deleted', async () => {
  fakeApi(log)
  renderApp('/audit-log')
  expect(await screen.findByRole('link', { name: 'Asha Rao' })).toHaveAttribute('href', '/employees/7')
  expect(screen.queryByRole('link', { name: 'Ben Cole' })).not.toBeInTheDocument()
})

test('filters by action', async () => {
  const api = fakeApi(log)
  const user = renderApp('/audit-log')
  await screen.findByText('Yearly review', { exact: false })
  await user.click(screen.getByRole('combobox', { name: 'Action' }))
  await user.click(await screen.findByRole('option', { name: 'Pay raised' }))
  await waitFor(() => expect(api.sent('GET /audit_events').at(-1)!.url.searchParams.get('action_name')).toBe('pay_raised'))
})

test('shows the value before and after each change, each in its own currency', async () => {
  fakeApi(log)
  renderApp('/audit-log')
  const row = await screen.findByRole('row', { name: /^Salary/ })
  expect(within(row).getByText('₹1,000').tagName).toBe('DEL')
  expect(within(row).getByText('$1,200').tagName).toBe('INS')
  expect(screen.getByText('Reason: Relocated')).toBeInTheDocument()
})

test('shows the full record of a deleted employee on request', async () => {
  fakeApi(log)
  const user = renderApp('/audit-log')
  expect(screen.queryByText('£58,000')).not.toBeInTheDocument()
  await user.click(await screen.findByRole('button', { name: 'Show what was deleted' }))
  expect(screen.getByText('£58,000')).toBeInTheDocument()
  expect(screen.getByText('1 Mar 2024')).toBeInTheDocument()
})

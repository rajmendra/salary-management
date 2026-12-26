import { screen, waitFor, within } from '@testing-library/react'
import { EMPLOYEE, fakeApi } from '../test/fakeApi'
import { renderApp } from '../test/renderApp'

test('shows the details with the monthly amount', async () => {
  fakeApi()
  renderApp('/employees/7')
  expect(await screen.findByRole('heading', { name: 'Asha Rao' })).toBeInTheDocument()
  expect(screen.getByText('₹100,000')).toBeInTheDocument()
})

test('deletes only after confirmation', async () => {
  const api = fakeApi({ 'DELETE /employees/7': () => ({ status: 204 }) })
  const user = renderApp('/employees/7')
  await user.click(await screen.findByRole('button', { name: 'Delete' }))
  expect(api.sent('DELETE /employees/7')).toHaveLength(0)

  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
  expect(await screen.findByRole('heading', { name: 'Employees' })).toBeInTheDocument()
  expect(api.sent('DELETE /employees/7')).toHaveLength(1)
  expect(api.sent('GET /employees/7')).toHaveLength(1)
})

test('asks for the salary again when the currency changes, and restores it on the way back', async () => {
  fakeApi({ 'PATCH /employees/7': () => ({ body: { employee: EMPLOYEE } }) })
  const user = renderApp('/employees/7')
  await user.click(await screen.findByRole('button', { name: 'Edit' }))
  await user.click(screen.getByRole('combobox', { name: /Country/ }))
  await user.click(await screen.findByRole('option', { name: 'United States' }))
  expect(screen.getByText('Was in INR. Enter the amount in USD.')).toBeInTheDocument()
  expect(screen.getByLabelText(/Annual salary/)).toHaveValue(null)

  await user.click(screen.getByRole('combobox', { name: /Country/ }))
  await user.click(await screen.findByRole('option', { name: 'India' }))
  expect(screen.getByLabelText(/Annual salary/)).toHaveValue(1200000)
})

test('explains when the employee does not exist', async () => {
  fakeApi({ 'GET /employees/7': () => ({ status: 404, body: { error: 'Not found.' } }) })
  renderApp('/employees/7')
  expect(await screen.findByText('Not found.')).toBeInTheDocument()
})

test('shows each past salary change with its size, reason and author', async () => {
  fakeApi()
  renderApp('/employees/7')
  const row = (await screen.findByText('Promotion')).closest('tr')!
  expect(within(row).getByText('+20.0%')).toBeInTheDocument()
  expect(within(row).getByText('Demo HR')).toBeInTheDocument()
})

test('asks for a reason only when the salary changes, and sends it', async () => {
  const api = fakeApi({ 'PATCH /employees/7': () => ({ body: { employee: EMPLOYEE } }) })
  const user = renderApp('/employees/7')
  await user.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(screen.queryByLabelText(/Reason for salary change/)).not.toBeInTheDocument()

  await user.clear(screen.getByLabelText(/Annual salary/))
  await user.type(screen.getByLabelText(/Annual salary/), '1300000')
  await user.type(screen.getByLabelText(/Reason for salary change/), 'Yearly review')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))

  await waitFor(() => expect(api.sent('PATCH /employees/7')[0].body).toMatchObject({ employee: { salary: '1300000' }, salary_change_reason: 'Yearly review' }))
})

test('adds a bank account and shows only its last four digits', async () => {
  const account = { id: 1, holder_name: 'Asha Rao', bank_name: 'Example Bank', bank_code: 'EXMP0001234', last_four: '4821', active: true, created_at: '2026-01-05T10:00:00Z', added_by: 'Demo HR' }
  const api = fakeApi({ 'POST /employees/7/bank_accounts': () => ({ status: 201, body: { bank_accounts: [account] } }) })
  const user = renderApp('/employees/7')

  await user.click(await screen.findByRole('button', { name: 'Add bank account' }))
  const dialog = await screen.findByRole('dialog')
  await user.type(within(dialog).getByLabelText(/Bank name/), 'Example Bank')
  await user.type(within(dialog).getByLabelText(/Bank code/), 'EXMP0001234')
  await user.type(within(dialog).getByLabelText(/Account number/), '123456784821')
  await user.click(within(dialog).getByRole('button', { name: 'Save account' }))

  expect(await screen.findByText('•••• 4821')).toBeInTheDocument()
  expect(api.sent('POST /employees/7/bank_accounts')[0].body).toMatchObject({ bank_account: { holder_name: 'Asha Rao', account_number: '123456784821' } })
  await waitFor(() => expect(document.body).not.toHaveTextContent('12345678'))
})

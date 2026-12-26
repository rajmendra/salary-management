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
})

test('warns that the salary needs a new amount when the currency changes', async () => {
  fakeApi({ 'PATCH /employees/7': () => ({ body: { employee: EMPLOYEE } }) })
  const user = renderApp('/employees/7')
  await user.click(await screen.findByRole('button', { name: 'Edit' }))
  await user.click(screen.getByRole('combobox', { name: /Country/ }))
  await user.click(await screen.findByRole('option', { name: 'United States' }))
  expect(screen.getByText('Was in INR. Enter the amount in USD.')).toBeInTheDocument()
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

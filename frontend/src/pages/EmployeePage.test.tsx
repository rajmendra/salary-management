import { screen, within } from '@testing-library/react'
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

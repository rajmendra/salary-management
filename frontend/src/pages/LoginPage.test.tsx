import { screen } from '@testing-library/react'
import { fakeApi } from '../test/fakeApi'
import { renderApp } from '../test/renderApp'

const loggedOut = () => ({ status: 401, body: { error: 'Please log in.' } })

test('logging in opens the employee list', async () => {
  const api = fakeApi({ 'GET /session': loggedOut, 'POST /session': () => ({ status: 201, body: { user: { name: 'Demo HR', email: 'hr@example.com' } } }) })
  const user = renderApp()

  await user.type(await screen.findByLabelText(/Email/), 'hr@example.com')
  await user.type(screen.getByLabelText(/Password/), 'secret-password')
  await user.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByRole('heading', { name: 'Employees' })).toBeInTheDocument()
  expect(api.sent('POST /session')[0].body).toEqual({ email: 'hr@example.com', password: 'secret-password' })
})

test('a wrong password shows the reason and stays on the login page', async () => {
  fakeApi({ 'GET /session': loggedOut, 'POST /session': () => ({ status: 401, body: { error: 'Wrong email or password.' } }) })
  const user = renderApp()

  await user.type(await screen.findByLabelText(/Email/), 'hr@example.com')
  await user.type(screen.getByLabelText(/Password/), 'nope')
  await user.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByText('Wrong email or password.')).toBeInTheDocument()
})

test('an expired session returns to the login page', async () => {
  fakeApi({ 'GET /employees': loggedOut })
  renderApp()
  expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
})

test('logging out returns to the login page', async () => {
  fakeApi({ 'DELETE /session': () => ({ status: 204 }) })
  const user = renderApp()
  await user.click(await screen.findByRole('button', { name: 'Log out' }))
  expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
})

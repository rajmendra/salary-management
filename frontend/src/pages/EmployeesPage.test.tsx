import { screen, waitFor, within } from '@testing-library/react'
import { EMPLOYEE, fakeApi } from '../test/fakeApi'
import { renderApp } from '../test/renderApp'

test('lists employees with their salary in the local currency', async () => {
  fakeApi()
  renderApp()
  const row = (await screen.findByRole('link', { name: 'Asha Rao' })).closest('tr')!
  expect(within(row).getByText('₹1,200,000')).toBeInTheDocument()
  expect(screen.getByText('1 found')).toBeInTheDocument()
})

test('searching waits for a pause and goes back to the first page', async () => {
  const api = fakeApi()
  const user = renderApp('/employees?page=3')
  await user.type(await screen.findByLabelText('Search'), 'asha')

  await waitFor(() => expect(api.sent('GET /employees').at(-1)!.url.searchParams.get('q')).toBe('asha'))
  expect(api.sent('GET /employees').at(-1)!.url.searchParams.has('page')).toBe(false)
  expect(api.sent('GET /employees')).toHaveLength(2)
})

test('offers sorting by salary only when one country is chosen', async () => {
  fakeApi()
  const user = renderApp()
  await screen.findByRole('link', { name: 'Asha Rao' })
  expect(screen.queryByRole('button', { name: 'Annual salary' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('combobox', { name: 'Country' }))
  await user.click(await screen.findByRole('option', { name: 'India' }))
  expect(await screen.findByRole('button', { name: 'Annual salary' })).toBeInTheDocument()
})

test('says so when nothing matches', async () => {
  fakeApi({ 'GET /employees': () => ({ body: { employees: [], meta: { total: 0, page: 1, per_page: 25 } } }) })
  renderApp()
  expect(await screen.findByText(/No employees match/)).toBeInTheDocument()
})

test('adds an employee, showing server errors beside the field first', async () => {
  let attempts = 0
  const api = fakeApi({
    'POST /employees': () => {
      attempts += 1
      return attempts === 1
        ? { status: 422, body: { error: 'Please check the highlighted fields.', fields: { email: ['has already been taken'] } } }
        : { status: 201, body: { employee: EMPLOYEE } }
    },
  })
  const user = renderApp()
  await user.click(await screen.findByRole('button', { name: 'Add employee' }))
  const dialog = await screen.findByRole('dialog')

  await user.type(within(dialog).getByLabelText(/Full name/), 'Asha Rao')
  await user.type(within(dialog).getByLabelText(/Email/), 'asha@example.com')
  for (const [name, option] of [['Country', 'India'], ['Department', 'Engineering'], ['Job title', 'Software Engineer']]) {
    await user.click(within(dialog).getByRole('combobox', { name: new RegExp(name) }))
    await user.click(await screen.findByRole('option', { name: option }))
  }
  await user.type(within(dialog).getByLabelText(/Annual salary/), '1200000')
  await user.type(within(dialog).getByLabelText(/Hire date/), '2024-03-01')
  await user.click(within(dialog).getByRole('button', { name: 'Add employee' }))

  expect(await within(dialog).findByText('has already been taken')).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: 'Add employee' }))

  expect(await screen.findByRole('heading', { name: 'Asha Rao' })).toBeInTheDocument()
  expect(api.sent('POST /employees')[0].body).toMatchObject({ employee: { full_name: 'Asha Rao', country_id: '1', salary: '1200000', hired_on: '2024-03-01' } })
})

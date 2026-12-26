import { screen, waitFor, within } from '@testing-library/react'
import { EMPLOYEE, fakeApi } from '../test/fakeApi'
import { renderApp } from '../test/renderApp'

const PREVIEW = { headcount: 3, inactive: 401, totals: [{ currency: 'INR', headcount: 3, before: '3000', after: '3300' }] }

async function openRaise(path?: string) {
  const user = renderApp(path)
  await user.click(await screen.findByRole('button', { name: 'Raise pay' }))
  const dialog = await screen.findByRole('dialog')
  await user.type(within(dialog).getByLabelText(/^Raise/), '10')
  await user.type(within(dialog).getByLabelText(/^Reason/), 'Yearly review')
  await user.click(within(dialog).getByRole('button', { name: 'Preview' }))
  return { user, dialog }
}

test('a raise is previewed, then approved for exactly the people shown', async () => {
  const api = fakeApi({ 'POST /salary_raises': ({ body }) => ({ body: 'expected_headcount' in (body as object) ? { headcount: 3 } : PREVIEW }) })
  const { user, dialog } = await openRaise('/employees?department_id=1')
  expect(await within(dialog).findByText(/₹3,000 to ₹3,300/)).toBeInTheDocument()
  expect(api.sent('POST /salary_raises')).toHaveLength(1)

  await user.click(within(dialog).getByRole('button', { name: 'Raise pay for 3 people' }))
  expect(await screen.findByText(/3 people now earn 10% more/)).toBeInTheDocument()
  expect(api.sent('POST /salary_raises')[1].body).toMatchObject({ filters: { department_id: '1' }, percent: '10', expected_headcount: 3 })
})

test('the preview says how many inactive employees are left out', async () => {
  fakeApi({ 'POST /salary_raises': () => ({ body: PREVIEW }) })
  const { dialog } = await openRaise()
  expect(await within(dialog).findByText('401 inactive employees are not included.')).toBeInTheDocument()
})

test('the new salaries show in the list as soon as a raise is approved', async () => {
  let salary = '1200000'
  fakeApi({
    'GET /employees': () => ({ body: { employees: [{ ...EMPLOYEE, salary }], meta: { total: 1, page: 1, per_page: 25 } } }),
    'POST /salary_raises': ({ body }) => {
      if (!('expected_headcount' in (body as object))) return { body: PREVIEW }
      salary = '1320000'
      return { body: { headcount: 3 } }
    },
  })
  const { user, dialog } = await openRaise()
  await user.click(await within(dialog).findByRole('button', { name: /Raise pay for/ }))
  await screen.findByText(/now earn 10% more/)
  expect(screen.getByText('₹1,320,000')).toBeInTheDocument()
})

test('changing the percentage discards the old preview', async () => {
  fakeApi({ 'POST /salary_raises': () => ({ body: PREVIEW }) })
  const { user, dialog } = await openRaise()
  await within(dialog).findByRole('button', { name: /Raise pay for/ })
  await user.type(within(dialog).getByLabelText(/^Raise/), '5')
  expect(within(dialog).queryByRole('button', { name: /Raise pay for/ })).not.toBeInTheDocument()
})

const REPORT = { saved: false, added: 1, updated: 2, unchanged: 4, salary_changes: 2, error_count: 0, errors: [] }

async function chooseFile() {
  const user = renderApp()
  await user.click(await screen.findByRole('button', { name: 'Upload file' }))
  await user.upload(await screen.findByLabelText('Employee file'), new File(['x'], 'people.csv', { type: 'text/csv' }))
  return user
}

test('an upload shows what will happen and saves only after approval', async () => {
  const api = fakeApi({ 'POST /employee_imports': ({ body }) => ({ body: { ...REPORT, saved: (body as FormData).get('save') === 'true' } }) })
  const user = await chooseFile()
  expect(await screen.findByText(/Nothing is saved yet/)).toHaveTextContent('1 added, 2 updated (2 with a new salary), 4 unchanged')
  expect((api.sent('POST /employee_imports')[0].body as FormData).get('save')).toBe('false')

  await user.click(screen.getByRole('button', { name: 'Save 3 changes' }))
  expect(await screen.findByText(/^Saved:/)).toBeInTheDocument()
})

test('a file with problems lists them and cannot be saved', async () => {
  fakeApi({ 'POST /employee_imports': () => ({ body: { ...REPORT, error_count: 1, errors: [{ row: 5, message: 'Country not found: Atlantis' }] } }) })
  await chooseFile()
  expect(await screen.findByText('Row 5: Country not found: Atlantis')).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Save/ })).not.toBeInTheDocument())
})

test('the export keeps the current filters', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:file')
  URL.revokeObjectURL = vi.fn()
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const api = fakeApi({ 'GET /employees/export': () => ({ body: 'file' }) })
  const user = renderApp('/employees?country_id=1&page=2')

  await user.click(await screen.findByRole('button', { name: 'Export to Excel' }))
  await waitFor(() => expect(click).toHaveBeenCalledOnce())
  expect(api.sent('GET /employees/export')[0].url.search).toBe('?country_id=1')
})

test('a refused export explains why', async () => {
  fakeApi({ 'GET /employees/export': () => ({ status: 429, body: { error: 'Too many requests. Please try again in a minute.' } }) })
  const user = renderApp()
  await user.click(await screen.findByRole('button', { name: 'Export to Excel' }))
  expect(await screen.findByText('Too many requests. Please try again in a minute.')).toBeInTheDocument()
})

test('the upload window offers the sample file', async () => {
  fakeApi()
  const user = renderApp()
  await user.click(await screen.findByRole('button', { name: 'Upload file' }))
  expect(await screen.findByRole('link', { name: 'Download sample file' })).toHaveAttribute('href', '/api/v1/employee_imports/sample')
})

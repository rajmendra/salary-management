import { screen, within } from '@testing-library/react'
import { fakeApi } from '../test/fakeApi'
import { renderApp } from '../test/renderApp'

const figures = { headcount: 6, minimum: '100000', maximum: '900000', average: '400000', median: '350000', monthly_cost: '200000' }
const titles = [
  { id: 1, name: 'Software Engineer', ...figures, average: '450000' },
  { id: 2, name: 'Data Analyst', ...figures, average: '250000' },
]
const insights = {
  'GET /insights/countries': () => ({ body: { countries: [{ id: 2, name: 'United States', currency: 'USD', headcount: 2 }, { id: 1, name: 'India', currency: 'INR', headcount: 6 }] } }),
  'GET /insights/countries/1/summary': () => ({
    body: { currency: 'INR', summary: figures, departments: [{ id: 1, name: 'Engineering', ...figures }], distribution: [{ from: '100000', to: '500000', headcount: 4 }, { from: '500000', to: '900000', headcount: 2 }] },
  }),
  'GET /insights/countries/1/job_titles': () => ({ body: { currency: 'INR', job_titles: titles } }),
  'GET /insights/countries/1/outliers': () => ({
    body: { currency: 'INR', total: 1, employees: [{ id: 7, full_name: 'Asha Rao', job_title: 'Software Engineer', salary: '900000', median: '350000', percent_from_median: 157 }] },
  }),
  'GET /insights/countries/1/overdue_reviews': () => ({
    body: { currency: 'INR', total: 80, employees: [{ id: 8, full_name: 'Ben Cole', job_title: 'Data Analyst', salary: '300000', unchanged_since: '2023-05-02' }] },
  }),
}

test('opens on the largest country with its minimum, average and maximum', async () => {
  fakeApi(insights)
  renderApp('/insights')
  const term = async (name: string) => (await screen.findByText(name, { selector: 'dt' })).nextSibling
  expect(await term('Minimum')).toHaveTextContent('₹100,000')
  expect(await term('Average')).toHaveTextContent('₹400,000')
  expect(await term('Maximum')).toHaveTextContent('₹900,000')
})

test('shows the average for the chosen job title', async () => {
  fakeApi(insights)
  const user = renderApp('/insights')
  const section = await screen.findByRole('region', { name: 'Pay by job title' })
  await within(section).findByText('Software Engineer')
  await user.click(within(section).getByRole('combobox', { name: 'Job title' }))
  await user.click(await screen.findByRole('option', { name: 'Data Analyst' }))
  expect(await within(section).findByText('Average for Data Analyst: ₹250,000')).toBeInTheDocument()
})

test('describes each bar of the distribution in words', async () => {
  fakeApi(insights)
  renderApp('/insights')
  expect(await screen.findByLabelText('₹100K to ₹500K: 4 employees')).toBeInTheDocument()
})

test('lists unusual pay with its direction', async () => {
  fakeApi(insights)
  renderApp('/insights')
  expect(await screen.findByText('157% above')).toBeInTheDocument()
})

test('says when a country has nobody', async () => {
  fakeApi({ ...insights, 'GET /insights/countries/2/summary': () => ({ body: { currency: 'USD', summary: { ...figures, headcount: 0 }, departments: [], distribution: [] } }) })
  renderApp('/insights?country_id=2')
  expect(await screen.findByText(/no active employees in United States/)).toBeInTheDocument()
})

test('lists people waiting for a raise and says how many are not shown', async () => {
  fakeApi(insights)
  renderApp('/insights')
  expect(await screen.findByText('2 May 2023')).toBeInTheDocument()
  expect(screen.getByText('Showing the first 1 of 80.')).toBeInTheDocument()
})

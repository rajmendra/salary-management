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
    body: { total: 1, employees: [{ id: 7, full_name: 'Asha Rao', job_title: 'Software Engineer', country: 'India', currency: 'INR', salary: '900000', median: '350000', percent_from_median: 157 }] },
  }),
  'GET /insights/countries/2/outliers': () => ({ body: { total: 0, employees: [] } }),
  'GET /insights/countries/2/overdue_reviews': () => ({ body: { total: 0, employees: [] } }),
  'GET /insights/countries/1/overdue_reviews': () => ({
    body: { total: 80, employees: [{ id: 8, full_name: 'Ben Cole', job_title: 'Data Analyst', country: 'India', currency: 'INR', salary: '300000', unchanged_since: '2023-05-02' }] },
  }),
}

test('shows the minimum, average and maximum for a country', async () => {
  fakeApi(insights)
  renderApp('/insights?country_id=1')
  const term = async (name: string) => (await screen.findByText(name, { selector: 'dt' })).nextSibling
  expect(await term('Minimum')).toHaveTextContent('₹100,000')
  expect(await term('Average')).toHaveTextContent('₹400,000')
  expect(await term('Maximum')).toHaveTextContent('₹900,000')
})

test('shows the average for the chosen job title', async () => {
  fakeApi(insights)
  const user = renderApp('/insights?country_id=1')
  const section = await screen.findByRole('region', { name: 'Pay by job title' })
  await within(section).findByText('Software Engineer')
  await user.click(within(section).getByRole('combobox', { name: 'Job title' }))
  await user.click(await screen.findByRole('option', { name: 'Data Analyst' }))
  expect(await within(section).findByText('Average for Data Analyst: ₹250,000')).toBeInTheDocument()
})

test('describes each bar of the distribution in words', async () => {
  fakeApi(insights)
  renderApp('/insights?country_id=1')
  expect(await screen.findByLabelText('₹100K to ₹500K: 4 employees')).toBeInTheDocument()
})

test('lists unusual pay with its direction', async () => {
  fakeApi(insights)
  renderApp('/insights?country_id=1')
  expect(await screen.findByText('157% above')).toBeInTheDocument()
})

test('says when a country has nobody', async () => {
  fakeApi({ ...insights, 'GET /insights/countries/2/summary': () => ({ body: { currency: 'USD', summary: { ...figures, headcount: 0 }, departments: [], distribution: [] } }) })
  renderApp('/insights?country_id=2')
  expect(await screen.findByText(/no active employees in United States/)).toBeInTheDocument()
})

test('lists people waiting for a raise and says how many are not shown', async () => {
  fakeApi(insights)
  renderApp('/insights?country_id=1')
  expect(await screen.findByText('2 May 2023')).toBeInTheDocument()
  expect(screen.getByText('Showing the first 1 of 80.')).toBeInTheDocument()
})

const everyCountry = {
  ...insights,
  'GET /insights/overview': () => ({
    body: {
      countries: [{ id: 1, name: 'India', currency: 'INR', ...figures }, { id: 2, name: 'United States', currency: 'USD', ...figures, headcount: 2, average: '90000' }],
      departments: [{ id: 1, name: 'Engineering', headcount: 6 }, { id: 2, name: 'Sales', headcount: 2 }],
    },
  }),
  'GET /insights/outliers': insights['GET /insights/countries/1/outliers'],
  'GET /insights/overdue_reviews': insights['GET /insights/countries/1/overdue_reviews'],
}

test('opens on all countries, each in its own currency, with people added up', async () => {
  fakeApi(everyCountry)
  renderApp('/insights')
  const section = await screen.findByRole('region', { name: '8 people in 2 countries' })
  expect(within(within(section).getByRole('row', { name: /India/ })).getByText('₹400,000')).toBeInTheDocument()
  expect(within(within(section).getByRole('row', { name: /United States/ })).getByText('$90,000')).toBeInTheDocument()
  expect(screen.getByText('2 (25.0%)')).toBeInTheDocument()
})

test('lists of people name the country when all countries are shown', async () => {
  fakeApi(everyCountry)
  renderApp('/insights')
  const section = await screen.findByRole('region', { name: 'Unusual pay' })
  expect(await within(section).findByRole('columnheader', { name: 'Country' })).toBeInTheDocument()
})

test('choosing a country in the table opens its details', async () => {
  fakeApi(everyCountry)
  const user = renderApp('/insights')
  await user.click(await screen.findByRole('link', { name: 'India' }))
  expect(await screen.findByRole('region', { name: 'Salary distribution' })).toBeInTheDocument()
})

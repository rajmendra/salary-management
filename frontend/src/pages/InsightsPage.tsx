import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, useSearchParams } from 'react-router'
import { useCountryHeadcounts, useCountrySummary, useJobTitleFigures, useOutliers, useOverdueReviews } from '../api/hooks'
import type { Figures } from '../api/types'
import { DistributionChart } from '../components/DistributionChart'
import { ErrorMessage, Loading } from '../components/Feedback'
import { FiguresTable } from '../components/FiguresTable'
import { Section } from '../components/Section'
import { SelectField } from '../components/SelectField'
import { count, date, money } from '../format'

export function InsightsPage() {
  const [params, setParams] = useSearchParams()
  const { data: countries, error } = useCountryHeadcounts()

  if (error) return <ErrorMessage error={error} />
  if (!countries) return <Loading />

  // Start with the country that has the most people.
  const largest = countries.reduce((a, b) => (b.headcount > a.headcount ? b : a), countries[0])
  const country = countries.find(({ id }) => String(id) === params.get('country_id')) ?? largest
  if (!country) return <Typography>No countries yet.</Typography>

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <div>
          <Typography variant="h1">Salary insights</Typography>
          <Typography color="text.secondary">Active employees only. All amounts are in {country.currency}, before tax.</Typography>
        </div>
        <SelectField
          label="Country" value={String(country.id)} sx={{ minWidth: 260 }}
          choices={countries.map(({ id, name, headcount }) => ({ value: id, name: `${name} (${count(headcount)})` }))}
          onChange={(value) => setParams({ country_id: value })}
        />
      </Box>
      <CountryInsights countryId={country.id} countryName={country.name} />
    </>
  )
}

function CountryInsights({ countryId, countryName }: { countryId: number; countryName: string }) {
  const { data, error } = useCountrySummary(countryId)

  if (error) return <ErrorMessage error={error} />
  if (!data) return <Loading />
  if (data.summary.headcount === 0) return <Paper sx={{ p: 4 }}>There are no active employees in {countryName}.</Paper>

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <FigureTiles figures={data.summary} currency={data.currency} />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { lg: '1fr 1fr' } }}>
        <Section title="Salary distribution" note="How many people are paid in each range">
          <DistributionChart buckets={data.distribution} currency={data.currency} />
        </Section>
        <Section title="Departments" note="Monthly cost is annual salary divided by 12, before employer costs">
          <FiguresTable firstColumn="Department" rows={data.departments} currency={data.currency} columns={['headcount', 'median', 'monthly_cost']} />
        </Section>
      </Box>
      <JobTitleSection countryId={countryId} />
      <OutlierSection countryId={countryId} />
      <OverdueSection countryId={countryId} />
    </Box>
  )
}

function FigureTiles({ figures, currency }: { figures: Figures; currency: string }) {
  const tiles = [
    ['Minimum', money(figures.minimum, currency)],
    ['Average', money(figures.average, currency)],
    ['Median', money(figures.median, currency)],
    ['Maximum', money(figures.maximum, currency)],
    ['Monthly cost', money(figures.monthly_cost, currency)],
    ['People', count(figures.headcount)],
  ]
  return (
    <Paper component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 2, p: 3 }}>
      {tiles.map(([name, value]) => (
        <div key={name}>
          <Typography component="dt" variant="body2" color="text.secondary">{name}</Typography>
          <Typography component="dd" sx={{ m: 0, fontSize: '1.25rem', fontWeight: 650 }}>{value}</Typography>
        </div>
      ))}
    </Paper>
  )
}

function JobTitleSection({ countryId }: { countryId: number }) {
  const { data, error } = useJobTitleFigures(countryId)
  const [params, setParams] = useSearchParams()
  const chosen = data?.job_titles.find(({ id }) => String(id) === params.get('job_title_id'))

  return (
    <Section
      title="Pay by job title"
      note={chosen ? `Average for ${chosen.name}: ${money(chosen.average, data!.currency)}` : 'Choose a job title to see its average'}
      action={
        <SelectField
          label="Job title" size="small" sx={{ minWidth: 240 }} value={chosen ? String(chosen.id) : ''} anyLabel="All job titles"
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          choices={(data?.job_titles ?? []).map(({ id, name }) => ({ value: id, name }))}
          onChange={(value) => setParams((current) => { current.set('job_title_id', value); return current })}
        />
      }
    >
      <ErrorMessage error={error} />
      {data && (
        <FiguresTable firstColumn="Job title" rows={chosen ? [chosen] : data.job_titles} currency={data.currency} columns={['headcount', 'average', 'median', 'minimum', 'maximum']} />
      )}
    </Section>
  )
}

function OutlierSection({ countryId }: { countryId: number }) {
  const { data, error } = useOutliers(countryId)

  return (
    <Section title="Unusual pay" note="More than 25% above or below the median for the same job title, in groups of five or more">
      <ErrorMessage error={error} />
      {data?.total === 0 && <Typography>Nobody is far from the median.</Typography>}
      {data && data.total > 0 && (
        <>
          <TableContainer sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell><TableCell>Job title</TableCell>
                  <TableCell align="right">Salary</TableCell><TableCell align="right">Median</TableCell><TableCell align="right">Difference</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.employees.map((person) => (
                  <TableRow key={person.id}>
                    <TableCell><Link component={RouterLink} to={`/employees/${person.id}`} underline="hover">{person.full_name}</Link></TableCell>
                    <TableCell>{person.job_title}</TableCell>
                    <TableCell align="right">{money(person.salary, data.currency)}</TableCell>
                    <TableCell align="right">{money(person.median, data.currency)}</TableCell>
                    <TableCell align="right">{Math.abs(person.percent_from_median)}% {person.percent_from_median > 0 ? 'above' : 'below'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {data.total > data.employees.length && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Showing the {data.employees.length} largest differences of {count(data.total)}.</Typography>
          )}
        </>
      )}
    </Section>
  )
}

function OverdueSection({ countryId }: { countryId: number }) {
  const { data, error } = useOverdueReviews(countryId)

  return (
    <Section title="No raise for a year or more" note="Counted from the last raise, or from the hire date if there has been none. Longest wait first.">
      <ErrorMessage error={error} />
      {data?.total === 0 && <Typography>Everyone has had a raise or joined within the last year.</Typography>}
      {data && data.total > 0 && (
        <>
          <TableContainer sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell><TableCell>Job title</TableCell>
                  <TableCell align="right">Salary</TableCell><TableCell align="right">Unchanged since</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.employees.map((person) => (
                  <TableRow key={person.id}>
                    <TableCell><Link component={RouterLink} to={`/employees/${person.id}`} underline="hover">{person.full_name}</Link></TableCell>
                    <TableCell>{person.job_title}</TableCell>
                    <TableCell align="right">{money(person.salary, data.currency)}</TableCell>
                    <TableCell align="right">{date(person.unchanged_since)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {data.total > data.employees.length && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Showing the first {data.employees.length} of {count(data.total)}.</Typography>
          )}
        </>
      )}
    </Section>
  )
}

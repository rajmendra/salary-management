import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import { useSearchParams } from 'react-router'
import { useCountryHeadcounts, useCountrySummary, useJobTitleFigures, useOutliers, useOverdueReviews } from '../api/hooks'
import type { Figures } from '../api/types'
import { AllCountries } from '../components/AllCountries'
import { DistributionChart } from '../components/DistributionChart'
import { ErrorMessage, Loading } from '../components/Feedback'
import { FiguresTable } from '../components/FiguresTable'
import { PeopleSection } from '../components/PeopleSection'
import { Section } from '../components/Section'
import { SelectField } from '../components/SelectField'
import { count, date, money } from '../format'

export function InsightsPage() {
  const [params, setParams] = useSearchParams()
  const { data: countries, error } = useCountryHeadcounts()

  if (error) return <ErrorMessage error={error} />
  if (!countries) return <Loading />

  const country = countries.find(({ id }) => String(id) === params.get('country_id'))

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <div>
          <Typography variant="h1">Salary insights</Typography>
          <Typography color="text.secondary">
            Active employees only, before tax. {country ? `All amounts are in ${country.currency}.` : 'Currencies are never added together.'}
          </Typography>
        </div>
        <SelectField
          label="Country" value={country ? String(country.id) : ''} anyLabel="All countries" sx={{ minWidth: 260 }}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          choices={countries.map(({ id, name, headcount }) => ({ value: id, name: `${name} (${count(headcount)})` }))}
          onChange={(value) => setParams(value ? { country_id: value } : {})}
        />
      </Box>
      <Box sx={{ display: 'grid', gap: 2 }}>
        {country ? <CountryInsights countryId={country.id} countryName={country.name} /> : <AllCountries />}
        <OutlierSection countryId={country?.id} />
        <OverdueSection countryId={country?.id} />
      </Box>
    </>
  )
}

function CountryInsights({ countryId, countryName }: { countryId: number; countryName: string }) {
  const { data, error } = useCountrySummary(countryId)

  if (error) return <ErrorMessage error={error} />
  if (!data) return <Loading />
  if (data.summary.headcount === 0) return <Paper sx={{ p: 4 }}>There are no active employees in {countryName}.</Paper>

  return (
    <>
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
    </>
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

function OutlierSection({ countryId }: { countryId?: number }) {
  const { data, error } = useOutliers(countryId)
  return (
    <PeopleSection
      title="Unusual pay" note="More than 25% above or below the median for the same job title and country, in groups of five or more. Largest difference first."
      empty="Nobody is far from the median." showCountry={!countryId} data={data} error={error}
      columns={[
        { name: 'Median', value: (person) => money(person.median, person.currency) },
        { name: 'Difference', value: ({ percent_from_median: percent }) => `${Math.abs(percent)}% ${percent > 0 ? 'above' : 'below'}` },
      ]}
    />
  )
}

function OverdueSection({ countryId }: { countryId?: number }) {
  const { data, error } = useOverdueReviews(countryId)
  return (
    <PeopleSection
      title="No raise for a year or more" note="Counted from the last raise, or from the hire date if there has been none. Longest wait first."
      empty="Everyone has had a raise or joined within the last year." showCountry={!countryId} data={data} error={error}
      columns={[{ name: 'Unchanged since', value: (person) => date(person.unchanged_since) }]}
    />
  )
}

import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import { useOverview } from '../api/hooks'
import { count, money } from '../format'
import { ErrorMessage, Loading } from './Feedback'
import { Section } from './Section'

const share = (part: number, whole: number) => `${((part / whole) * 100).toFixed(1)}%`

// Every country side by side. There is no total for pay, because that would add up different currencies.
export function AllCountries() {
  const { data, error } = useOverview()

  if (error) return <ErrorMessage error={error} />
  if (!data) return <Loading />

  const people = data.countries.reduce((sum, { headcount }) => sum + headcount, 0)
  if (people === 0) return <Typography>There are no active employees yet.</Typography>

  return (
    <>
      <Section title={`${count(people)} people in ${data.countries.length} ${data.countries.length === 1 ? 'country' : 'countries'}`} note="Each country is shown in its own currency. Choose one to see more.">
        <TableContainer>
          <Table size="small" sx={{ '& td': { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } }}>
            <TableHead>
              <TableRow>
                <TableCell>Country</TableCell>
                {['People', 'Minimum', 'Average', 'Median', 'Maximum', 'Monthly cost'].map((name) => <TableCell key={name} align="right">{name}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.countries.map((country) => (
                <TableRow key={country.id} hover>
                  <TableCell component="th" scope="row">
                    <Link component={RouterLink} to={`/insights?country_id=${country.id}`} underline="hover" sx={{ fontWeight: 600 }}>{country.name}</Link>
                  </TableCell>
                  <TableCell align="right">{count(country.headcount)}</TableCell>
                  {[country.minimum, country.average, country.median, country.maximum, country.monthly_cost].map((amount, index) => (
                    <TableCell key={index} align="right">{money(amount, country.currency)}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Section>

      <Section title="People by department" note="Active employees in all countries">
        <Box component="ul" sx={{ display: 'grid', gap: 1, m: 0, p: 0, listStyle: 'none' }}>
          {data.departments.map(({ id, name, headcount }) => (
            <Box component="li" key={id} sx={{ display: 'grid', gridTemplateColumns: { xs: '120px 1fr 100px', sm: '160px 1fr 120px' }, gap: 2, alignItems: 'center' }}>
              <Typography variant="body2">{name}</Typography>
              <Box sx={{ height: 14, borderRadius: '0 4px 4px 0', bgcolor: 'primary.main', width: share(headcount, Math.max(...data.departments.map((d) => d.headcount))) }} />
              <Typography variant="body2" sx={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{count(headcount)} ({share(headcount, people)})</Typography>
            </Box>
          ))}
        </Box>
      </Section>
    </>
  )
}

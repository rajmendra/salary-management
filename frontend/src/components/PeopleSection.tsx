import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import { count, money } from '../format'
import { ErrorMessage } from './Feedback'
import { Section } from './Section'

type Person = { id: number; full_name: string; job_title: string; country: string; currency: string; salary: string }
type Column<T> = { name: string; value: (person: T) => string }

type Props<T> = {
  title: string
  note: string
  empty: string
  showCountry: boolean
  columns: Column<T>[]
  data?: { total: number; employees: T[] }
  error: Error | null
}

// A list of people HR may want to look at, with the reason in the last columns.
export function PeopleSection<T extends Person>({ title, note, empty, showCountry, columns, data, error }: Props<T>) {
  return (
    <Section title={title} note={note}>
      <ErrorMessage error={error} />
      {data?.total === 0 && <Typography>{empty}</Typography>}
      {data && data.total > 0 && (
        <>
          <TableContainer sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader sx={{ '& td': { fontVariantNumeric: 'tabular-nums' } }}>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Job title</TableCell>
                  {showCountry && <TableCell>Country</TableCell>}
                  <TableCell align="right">Salary</TableCell>
                  {columns.map(({ name }) => <TableCell key={name} align="right">{name}</TableCell>)}
                </TableRow>
              </TableHead>
              <TableBody>
                {data.employees.map((person) => (
                  <TableRow key={person.id}>
                    <TableCell><Link component={RouterLink} to={`/employees/${person.id}`} underline="hover">{person.full_name}</Link></TableCell>
                    <TableCell>{person.job_title}</TableCell>
                    {showCountry && <TableCell>{person.country}</TableCell>}
                    <TableCell align="right">{money(person.salary, person.currency)}</TableCell>
                    {columns.map(({ name, value }) => <TableCell key={name} align="right">{value(person)}</TableCell>)}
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

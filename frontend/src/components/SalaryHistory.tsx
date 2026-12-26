import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import type { SalaryChange } from '../api/types'
import { date, money } from '../format'
import { Section } from './Section'

// A percentage only makes sense when both amounts are in the same currency.
function difference({ old_salary, new_salary, old_currency, new_currency }: SalaryChange): string {
  if (old_currency !== new_currency) return 'New currency'
  const percent = (Number(new_salary) / Number(old_salary) - 1) * 100
  return `${percent > 0 ? '+' : ''}${percent.toFixed(1)}%`
}

export function SalaryHistory({ changes }: { changes: SalaryChange[] }) {
  return (
    <Section title="Salary history">
      {changes.length === 0 ? (
        <Typography color="text.secondary">No changes since this person was added.</Typography>
      ) : (
        <TableContainer>
          <Table size="small" sx={{ '& td': { fontVariantNumeric: 'tabular-nums' } }}>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell><TableCell align="right">From</TableCell><TableCell align="right">To</TableCell>
                <TableCell align="right">Change</TableCell><TableCell>Reason</TableCell><TableCell>Changed by</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {changes.map((change) => (
                <TableRow key={change.id}>
                  <TableCell>{date(change.created_at)}</TableCell>
                  <TableCell align="right">{money(change.old_salary, change.old_currency)}</TableCell>
                  <TableCell align="right">{money(change.new_salary, change.new_currency)}</TableCell>
                  <TableCell align="right">{difference(change)}</TableCell>
                  <TableCell>{change.reason}</TableCell>
                  <TableCell>{change.changed_by ?? 'Not recorded'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Section>
  )
}

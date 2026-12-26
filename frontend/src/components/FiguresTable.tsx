import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import type { Figures, GroupFigures } from '../api/types'
import { count, money } from '../format'

const NAMES = { headcount: 'People', average: 'Average', median: 'Median', minimum: 'Minimum', maximum: 'Maximum', monthly_cost: 'Monthly cost' }

type Props = { firstColumn: string; rows: GroupFigures[]; currency: string; columns: (keyof Figures)[] }

export function FiguresTable({ firstColumn, rows, currency, columns }: Props) {
  return (
    <TableContainer>
      <Table size="small" sx={{ '& td': { fontVariantNumeric: 'tabular-nums' } }}>
        <TableHead>
          <TableRow>
            <TableCell>{firstColumn}</TableCell>
            {columns.map((column) => <TableCell key={column} align="right">{NAMES[column]}</TableCell>)}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell component="th" scope="row">{row.name}</TableCell>
              {columns.map((column) => (
                <TableCell key={column} align="right">{column === 'headcount' ? count(row.headcount) : money(row[column], currency)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

import Chip from '@mui/material/Chip'
import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableSortLabel from '@mui/material/TableSortLabel'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import type { Employee, EmployeeQuery } from '../api/types'
import { date, label, money } from '../format'

const COLUMNS = [
  { key: 'full_name', name: 'Name' },
  { key: 'job_title', name: 'Job title' },
  { key: 'department', name: 'Department' },
  { key: 'country', name: 'Country' },
  { key: 'salary', name: 'Annual salary', numeric: true },
  { key: 'hired_on', name: 'Hired' },
]

type Props = {
  employees: Employee[]
  query: EmployeeQuery
  onSort: (sort: string, direction: string) => void
}

export function EmployeeTable({ employees, query, onSort }: Props) {
  const sort = query.sort ?? 'full_name'
  const direction = query.direction === 'desc' ? 'desc' : 'asc'

  function header({ key, name }: (typeof COLUMNS)[number]) {
    // The API refuses this sort without a country: amounts in different currencies cannot be ranked.
    if (key === 'salary' && !query.country_id) {
      return <Tooltip title="Choose a country to sort by salary, because currencies differ"><span>{name}</span></Tooltip>
    }
    return (
      <TableSortLabel active={sort === key} direction={sort === key ? direction : 'asc'} onClick={() => onSort(key, sort === key && direction === 'asc' ? 'desc' : 'asc')}>
        {name}
      </TableSortLabel>
    )
  }

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            {COLUMNS.map((column) => (
              <TableCell key={column.key} align={column.numeric ? 'right' : 'left'} sortDirection={sort === column.key ? direction : false}>{header(column)}</TableCell>
            ))}
            <TableCell>Status</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {employees.map((employee) => (
            <TableRow key={employee.id} hover>
              <TableCell>
                <Link component={RouterLink} to={`/employees/${employee.id}`} underline="hover" sx={{ fontWeight: 600 }}>{employee.full_name}</Link>
                <Typography variant="caption" component="div" color="text.secondary">{employee.employee_code}</Typography>
              </TableCell>
              <TableCell>{employee.job_title.name}</TableCell>
              <TableCell>{employee.department.name}</TableCell>
              <TableCell>{employee.country.name}</TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{money(employee.salary, employee.currency)}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{date(employee.hired_on)}</TableCell>
              <TableCell><Chip size="small" label={label(employee.status)} color={employee.status === 'active' ? 'success' : 'default'} variant="outlined" /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

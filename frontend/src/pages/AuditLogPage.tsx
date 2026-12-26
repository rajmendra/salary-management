import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { useAuditLog } from '../api/hooks'
import type { AuditEvent } from '../api/types'
import { AuditDetailsView } from '../components/AuditDetailsView'
import { ErrorMessage } from '../components/Feedback'
import { optionChoices, SelectField } from '../components/SelectField'
import { dateTime, label } from '../format'

export function AuditLogPage() {
  const [query, setQuery] = useState({ user_id: '', action_name: '', page: 1 })
  const { data, error, isFetching } = useAuditLog(query)
  const select = { size: 'small' as const, sx: { minWidth: 220 }, slotProps: { select: { displayEmpty: true }, inputLabel: { shrink: true } } }

  return (
    <>
      <Typography variant="h1">Audit log</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>What each HR user did, newest first. Entries cannot be changed or deleted here.</Typography>
      <Paper>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, p: 2 }}>
          <SelectField label="User" anyLabel="All users" value={query.user_id} choices={optionChoices(data?.users)} onChange={(user_id) => setQuery({ ...query, user_id, page: 1 })} {...select} />
          <SelectField
            label="Action" anyLabel="All actions" value={query.action_name} choices={(data?.actions ?? []).map((value) => ({ value, name: label(value) }))}
            onChange={(action_name) => setQuery({ ...query, action_name, page: 1 })} {...select}
          />
        </Box>
        <Box sx={{ height: 4 }}>{isFetching && <LinearProgress />}</Box>
        <ErrorMessage error={error} />
        {data?.audit_events.length === 0 && <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>No entries match.</Typography>}
        {data && data.audit_events.length > 0 && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>{['When', 'User', 'Action', 'Employee', 'Details', 'IP address'].map((name) => <TableCell key={name}>{name}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>{data.audit_events.map((event) => <Entry key={event.id} event={event} />)}</TableBody>
            </Table>
          </TableContainer>
        )}
        {data && (
          <TablePagination
            component="div" count={data.meta.total} page={data.meta.page - 1} rowsPerPage={data.meta.per_page} rowsPerPageOptions={[data.meta.per_page]}
            onPageChange={(_, page) => setQuery({ ...query, page: page + 1 })}
          />
        )}
      </Paper>
    </>
  )
}

function Entry({ event }: { event: AuditEvent }) {
  const { action, employee_id: id, employee_name: name } = event
  return (
    <TableRow sx={{ '& > td': { verticalAlign: 'top' } }}>
      <TableCell sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{dateTime(event.created_at)}</TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap' }}>{event.user_name}</TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{label(action)}</TableCell>
      <TableCell>{id && action !== 'employee_deleted' ? <Link component={RouterLink} to={`/employees/${id}`} underline="hover">{name}</Link> : name}</TableCell>
      <TableCell sx={{ minWidth: 320, overflowWrap: 'anywhere' }}><AuditDetailsView event={event} /></TableCell>
      <TableCell>{event.ip_address}</TableCell>
    </TableRow>
  )
}

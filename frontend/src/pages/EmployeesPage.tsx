import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useEmployees, useExportEmployees } from '../api/hooks'
import type { EmployeeQuery } from '../api/types'
import { EmployeeFilters } from '../components/EmployeeFilters'
import { EmployeeForm } from '../components/EmployeeForm'
import { EmployeeTable } from '../components/EmployeeTable'
import { ErrorMessage } from '../components/Feedback'
import { RaiseDialog } from '../components/RaiseDialog'
import { UploadDialog } from '../components/UploadDialog'
import { count } from '../format'

export function EmployeesPage() {
  // The address holds the filters, so Back, refresh and shared links all keep them.
  const [params, setParams] = useSearchParams()
  const query: EmployeeQuery = Object.fromEntries(params)
  const { data, error, isFetching } = useEmployees(query)
  const [dialog, setDialog] = useState<'add' | 'upload' | 'raise' | null>(null)
  const navigate = useNavigate()
  const exporting = useExportEmployees()

  const change = useCallback((changes: EmployeeQuery) => {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (!('page' in changes)) next.delete('page')
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, String(value))
        else next.delete(key)
      }
      if (!next.get('country_id') && next.get('sort') === 'salary') next.delete('sort')
      return next
    }, { replace: true })
  }, [setParams])

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <div>
          <Typography variant="h1">Employees</Typography>
          <Typography color="text.secondary" aria-live="polite">{data ? `${count(data.meta.total)} found` : 'Loading…'}</Typography>
        </div>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button loading={exporting.isPending} onClick={() => exporting.mutate(query)}>Export to Excel</Button>
          <Button onClick={() => setDialog('upload')}>Upload file</Button>
          <Button onClick={() => setDialog('raise')}>Raise pay</Button>
          <Button variant="contained" onClick={() => setDialog('add')}>Add employee</Button>
        </Box>
      </Box>

      <ErrorMessage error={exporting.error} />
      <Paper>
        <EmployeeFilters query={query} onChange={change} />
        <Box sx={{ height: 4 }}>{isFetching && <LinearProgress />}</Box>
        <ErrorMessage error={error} />
        {data && data.employees.length > 0 && (
          <EmployeeTable employees={data.employees} query={query} onSort={(sort, direction) => change({ sort, direction })} />
        )}
        {data?.employees.length === 0 && (
          <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>No employees match. Try removing a filter.</Typography>
        )}
        {data && (
          <TablePagination
            component="div" count={data.meta.total} page={data.meta.page - 1} rowsPerPage={data.meta.per_page} rowsPerPageOptions={[25, 50, 100]}
            onPageChange={(_, page) => change({ page: page + 1 })} onRowsPerPageChange={(e) => change({ per_page: Number(e.target.value) })}
          />
        )}
      </Paper>

      {dialog === 'add' && <EmployeeForm onClose={() => setDialog(null)} onSaved={(id) => navigate(`/employees/${id}`)} />}
      {dialog === 'upload' && <UploadDialog onClose={() => setDialog(null)} />}
      {dialog === 'raise' && <RaiseDialog query={query} onClose={() => setDialog(null)} />}
    </>
  )
}

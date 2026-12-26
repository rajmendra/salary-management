import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { AuditEvent } from '../api/types'
import { auditText, fieldText } from '../auditText'
import { label } from '../format'

// The database does not keep the order of the fields.
const ORDER = ['full_name', 'email', 'job_title', 'department', 'country', 'salary', 'employment_type', 'status', 'hired_on']
const inOrder = <T,>(fields: Record<string, T>) => Object.entries(fields).sort(([a], [b]) => ORDER.indexOf(a) - ORDER.indexOf(b))

const table = {
  borderCollapse: 'collapse', mt: 0.5, width: '100%', maxWidth: 560,
  '& th, & td': { textAlign: 'left', py: 0.5, pr: 2, borderTop: 1, borderColor: 'divider', fontWeight: 400, verticalAlign: 'top' },
  '& thead th': { color: 'text.secondary', border: 0 },
} as const

// What an entry holds: a sentence, then the old and new values or the full record.
export function AuditDetailsView({ event }: { event: AuditEvent }) {
  const { action, details } = event
  const { changes, record, currencies } = details
  const [open, setOpen] = useState(false)

  return (
    <>
      {auditText(action, details)}
      {changes && (
        <Box component="table" sx={table}>
          <thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead>
          <tbody>
            {inOrder(changes).map(([field, [before, after]]) => (
              <tr key={field}>
                <th scope="row">{label(field)}</th>
                <Typography component="td" variant="body2" color="text.secondary"><del>{fieldText(field, before, currencies?.[0])}</del></Typography>
                <td><Box component="ins" sx={{ textDecoration: 'none', fontWeight: 650 }}>{fieldText(field, after, currencies?.[1])}</Box></td>
              </tr>
            ))}
          </tbody>
        </Box>
      )}
      {record && (
        <div>
          <Button size="small" sx={{ px: 0 }} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Hide record' : action === 'employee_deleted' ? 'Show what was deleted' : 'Show what was added'}
          </Button>
          {open && (
            <Box component="table" sx={table}>
              <tbody>
                {inOrder(record).map(([field, value]) => (
                  <tr key={field}><th scope="row">{label(field)}</th><td>{fieldText(field, value, details.currency)}</td></tr>
                ))}
              </tbody>
            </Box>
          )}
        </div>
      )}
    </>
  )
}

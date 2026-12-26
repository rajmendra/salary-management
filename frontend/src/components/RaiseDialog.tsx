import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type FormEvent, useState } from 'react'
import { useApplyRaise, usePreviewRaise } from '../api/hooks'
import type { EmployeeQuery } from '../api/types'
import { count, money } from '../format'
import { ErrorMessage } from './Feedback'

// Two steps: see what the raise would cost, then approve exactly that.
export function RaiseDialog({ query, onClose }: { query: EmployeeQuery; onClose: () => void }) {
  const [percent, setPercent] = useState('')
  const [reason, setReason] = useState('')
  const preview = usePreviewRaise()
  const apply = useApplyRaise()

  const { q, country_id, department_id, job_title_id, status } = query
  const input = { filters: { q, country_id, department_id, job_title_id, status }, percent, reason }
  const filtered = Object.values(input.filters).some(Boolean)
  const people = (n: number) => `${count(n)} ${n === 1 ? 'person' : 'people'}`

  function submit(event: FormEvent) {
    event.preventDefault()
    preview.mutate(input)
  }

  if (apply.data) {
    return (
      <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
        <DialogTitle>Pay raised</DialogTitle>
        <DialogContent><Alert severity="success">{people(apply.data.headcount)} now earn {percent}% more. Each change is in their salary history.</Alert></DialogContent>
        <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
      </Dialog>
    )
  }

  // Any edit makes the old preview wrong, so it is cleared.
  const edit = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value)
    preview.reset()
    apply.reset()
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={submit}>
        <DialogTitle>Raise pay</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>
          <Typography>{filtered ? 'Applies to the active employees that match your current filters.' : 'No filters are set, so this applies to every active employee.'}</Typography>
          <TextField
            label="Raise" type="number" required value={percent} onChange={edit(setPercent)}
            slotProps={{ htmlInput: { min: 0.01, max: 50, step: 0.01 }, input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
          />
          <TextField label="Reason" required value={reason} onChange={edit(setReason)} placeholder="For example, yearly review" slotProps={{ htmlInput: { maxLength: 200 } }} />

          {preview.data && preview.data.headcount === 0 && <Alert severity="info">No active employees match these filters.</Alert>}
          {preview.data && preview.data.headcount > 0 && (
            <Alert severity="warning" icon={false}>
              <strong>{people(preview.data.headcount)} will get a {percent}% raise.</strong> Total yearly pay:
              <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
                {preview.data.totals.map(({ currency, headcount, before, after }) => (
                  <li key={currency}>{people(headcount)}: {money(before, currency)} to {money(after, currency)}</li>
                ))}
              </ul>
              {preview.data.inactive > 0 && (
                <p style={{ margin: '8px 0 0' }}>{count(preview.data.inactive)} inactive {preview.data.inactive === 1 ? 'employee is' : 'employees are'} not included.</p>
              )}
            </Alert>
          )}
          <ErrorMessage error={preview.error ?? apply.error} />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          {preview.data && preview.data.headcount > 0 ? (
            <Button variant="contained" loading={apply.isPending} onClick={() => apply.mutate({ ...input, expected_headcount: preview.data.headcount })}>
              Raise pay for {people(preview.data.headcount)}
            </Button>
          ) : (
            <Button type="submit" variant="contained" loading={preview.isPending}>Preview</Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  )
}

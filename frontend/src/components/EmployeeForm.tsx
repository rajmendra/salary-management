import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { type FormEvent, useState } from 'react'
import { ApiError } from '../api/client'
import { useReferenceData, useSaveEmployee } from '../api/hooks'
import type { Employee, EmployeeInput } from '../api/types'
import { label } from '../format'
import { ErrorMessage } from './Feedback'
import { optionChoices, SelectField } from './SelectField'

const BLANK: EmployeeInput = {
  full_name: '', email: '', country_id: '', department_id: '', job_title_id: '',
  salary: '', employment_type: 'full_time', status: 'active', hired_on: '',
}

function toInput(employee: Employee): EmployeeInput {
  const { full_name, email, salary, employment_type, status, hired_on, country, department, job_title } = employee
  return {
    full_name, email, salary, employment_type, status, hired_on,
    country_id: country.id, department_id: department.id, job_title_id: job_title.id,
  }
}

type Props = { employee?: Employee; onClose: () => void; onSaved?: (id: number) => void }

export function EmployeeForm({ employee, onClose, onSaved }: Props) {
  const [input, setInput] = useState(employee ? toInput(employee) : BLANK)
  const [reason, setReason] = useState('')
  const { data: reference } = useReferenceData()
  const save = useSaveEmployee(employee?.id)

  const fields = save.error instanceof ApiError ? save.error.fields : {}
  const currency = reference?.countries.find(({ id }) => id === Number(input.country_id))?.currency_code
  const currencyChanged = employee && currency && currency !== employee.currency
  const payChanged = employee && (currencyChanged || Number(input.salary) !== Number(employee.salary))

  // Props shared by every field: its value, its handler and its error from the server.
  function field(name: keyof EmployeeInput, errorKey: string = name) {
    const messages = fields[errorKey]
    return { value: String(input[name]), error: Boolean(messages), helperText: messages?.join(', '), required: true }
  }
  // An amount means something else in another currency, so it has to be entered again.
  function changeCountry(value: string) {
    const next = reference?.countries.find(({ id }) => id === Number(value))?.currency_code
    const salary = next === employee?.currency ? employee!.salary : ''
    setInput((current) => ({ ...current, country_id: Number(value), ...(currency && next !== currency ? { salary } : {}) }))
  }
  const set = (name: keyof EmployeeInput) => (value: string) => setInput((current) => ({ ...current, [name]: value }))

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate({ employee: input, salary_change_reason: payChanged ? reason : undefined }, {
      onSuccess: (data) => {
        onSaved?.(data.employee.id)
        onClose()
      },
    })
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={submit}>
        <DialogTitle>{employee ? `Edit ${employee.full_name}` : 'Add employee'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, gridTemplateColumns: { sm: '1fr 1fr' }, pt: '8px !important' }}>
          <TextField label="Full name" {...field('full_name')} onChange={(e) => set('full_name')(e.target.value)} />
          <TextField label="Email" type="email" {...field('email')} onChange={(e) => set('email')(e.target.value)} />
          <SelectField label="Country" {...field('country_id', 'country')} choices={optionChoices(reference?.countries)} onChange={changeCountry} />
          <TextField
            label="Annual salary" type="number" {...field('salary')} onChange={(e) => set('salary')(e.target.value)}
            helperText={fields.salary?.join(', ') ?? (currencyChanged ? `Was in ${employee.currency}. Enter the amount in ${currency}.` : 'Before tax')}
            slotProps={{
              htmlInput: { min: 0.01, step: 0.01 },
              input: { startAdornment: currency && <InputAdornment position="start">{currency}</InputAdornment> },
            }}
          />
          <SelectField label="Department" {...field('department_id', 'department')} choices={optionChoices(reference?.departments)} onChange={set('department_id')} />
          <SelectField label="Job title" {...field('job_title_id', 'job_title')} choices={optionChoices(reference?.job_titles)} onChange={set('job_title_id')} />
          <SelectField
            label="Employment type" {...field('employment_type')} onChange={set('employment_type')}
            choices={(reference?.employment_types ?? [input.employment_type]).map((value) => ({ value, name: label(value) }))}
          />
          <SelectField
            label="Status" {...field('status')} onChange={set('status')}
            choices={(reference?.statuses ?? [input.status]).map((value) => ({ value, name: label(value) }))}
          />
          <TextField label="Hire date" type="date" {...field('hired_on')} onChange={(e) => set('hired_on')(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          {payChanged && (
            <TextField
              label="Reason for salary change" required value={reason} onChange={(e) => setReason(e.target.value)} sx={{ gridColumn: '1 / -1' }}
              error={Boolean(fields.salary_change_reason)} helperText="Kept in the salary history" slotProps={{ htmlInput: { maxLength: 200 } }}
            />
          )}
          <div style={{ gridColumn: '1 / -1' }}><ErrorMessage error={save.error} /></div>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" loading={save.isPending}>{employee ? 'Save changes' : 'Add employee'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

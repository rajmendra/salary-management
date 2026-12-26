import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import { useEffect, useState } from 'react'
import { useReferenceData } from '../api/hooks'
import type { EmployeeQuery } from '../api/types'
import { label } from '../format'
import { optionChoices, SelectField } from './SelectField'

type Props = { query: EmployeeQuery; onChange: (changes: EmployeeQuery) => void }

export function EmployeeFilters({ query, onChange }: Props) {
  const { data: reference } = useReferenceData()
  const [text, setText] = useState(query.q ?? '')

  // Wait for a pause in typing, so each letter does not start a search.
  useEffect(() => {
    if (text === (query.q ?? '')) return
    const timer = setTimeout(() => onChange({ q: text }), 300)
    return () => clearTimeout(timer)
  }, [text, query.q, onChange])

  const filtered = [query.q, query.country_id, query.department_id, query.job_title_id, query.status].some(Boolean)
  const select = (name: 'country_id' | 'department_id' | 'job_title_id' | 'status') => ({
    size: 'small' as const, value: query[name] ?? '', sx: { minWidth: 150, flex: '1 1 150px' },
    slotProps: { select: { displayEmpty: true }, inputLabel: { shrink: true } },
    onChange: (value: string) => onChange({ [name]: value }),
  })

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, p: 2 }}>
      <TextField
        size="small" type="search" label="Search" placeholder="Name, email or code" value={text}
        onChange={(e) => setText(e.target.value)} sx={{ flex: '2 1 220px' }} slotProps={{ inputLabel: { shrink: true } }}
      />
      <SelectField label="Country" anyLabel="All countries" choices={optionChoices(reference?.countries)} {...select('country_id')} />
      <SelectField label="Department" anyLabel="All departments" choices={optionChoices(reference?.departments)} {...select('department_id')} />
      <SelectField label="Job title" anyLabel="All job titles" choices={optionChoices(reference?.job_titles)} {...select('job_title_id')} />
      <SelectField label="Status" anyLabel="Any status" choices={(reference?.statuses ?? []).map((value) => ({ value, name: label(value) }))} {...select('status')} />
      {filtered && (
        <Button onClick={() => { setText(''); onChange({ q: '', country_id: '', department_id: '', job_title_id: '', status: '' }) }}>
          Clear
        </Button>
      )}
    </Box>
  )
}

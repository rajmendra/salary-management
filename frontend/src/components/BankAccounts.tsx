import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type FormEvent, useState } from 'react'
import { ApiError } from '../api/client'
import { useAddBankAccount, useBankAccounts } from '../api/hooks'
import type { BankAccountInput, Employee } from '../api/types'
import { date } from '../format'
import { ErrorMessage } from './Feedback'
import { Section } from './Section'

export function BankAccounts({ employee }: { employee: Employee }) {
  const { data: accounts, error } = useBankAccounts(employee.id)
  const [adding, setAdding] = useState(false)

  return (
    <Section
      title="Bank account" note="The full number is encrypted and cannot be viewed again"
      action={<Button onClick={() => setAdding(true)}>{accounts?.length ? 'Replace bank account' : 'Add bank account'}</Button>}
    >
      <ErrorMessage error={error} />
      {accounts?.length === 0 && <Typography color="text.secondary">No bank account yet.</Typography>}
      {accounts && accounts.length > 0 && (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Account</TableCell><TableCell>Bank</TableCell><TableCell>Holder</TableCell>
                <TableCell>Added</TableCell><TableCell>Added by</TableCell><TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {accounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell>•••• {account.last_four}</TableCell>
                  <TableCell>{account.bank_name} ({account.bank_code})</TableCell>
                  <TableCell>{account.holder_name}</TableCell>
                  <TableCell>{date(account.created_at)}</TableCell>
                  <TableCell>{account.added_by ?? 'Not recorded'}</TableCell>
                  <TableCell><Chip size="small" variant="outlined" color={account.active ? 'success' : 'default'} label={account.active ? 'Active' : 'Replaced'} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {adding && <BankAccountForm employee={employee} onClose={() => setAdding(false)} />}
    </Section>
  )
}

const FIELDS: { name: keyof BankAccountInput; label: string; hint?: string }[] = [
  { name: 'holder_name', label: 'Account holder' },
  { name: 'bank_name', label: 'Bank name' },
  { name: 'bank_code', label: 'Bank code', hint: 'Such as IFSC, SWIFT or sort code' },
  { name: 'account_number', label: 'Account number or IBAN' },
]

function BankAccountForm({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const [input, setInput] = useState<BankAccountInput>({ holder_name: employee.full_name, bank_name: '', bank_code: '', account_number: '' })
  const add = useAddBankAccount(employee.id)
  const errors = add.error instanceof ApiError ? add.error.fields : {}

  function submit(event: FormEvent) {
    event.preventDefault()
    add.mutate(input, { onSuccess: onClose })
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <form onSubmit={submit} autoComplete="off">
        <DialogTitle>Bank account for {employee.full_name}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
          {FIELDS.map(({ name, label, hint }) => (
            <TextField
              key={name} label={label} required value={input[name]} error={Boolean(errors[name])} helperText={errors[name]?.join(', ') ?? hint}
              onChange={(event) => setInput({ ...input, [name]: event.target.value })}
            />
          ))}
          <ErrorMessage error={add.error} />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" loading={add.isPending}>Save account</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

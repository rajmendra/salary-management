import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import type { ReactNode } from 'react'
import { ErrorMessage } from './Feedback'

type Props = {
  title: string
  children: ReactNode
  action: string
  busy: boolean
  error: Error | null
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({ title, children, action, busy, error, onConfirm, onClose }: Props) {
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {children}
        <ErrorMessage error={error} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={onConfirm} loading={busy} color="error" variant="contained">{action}</Button>
      </DialogActions>
    </Dialog>
  )
}

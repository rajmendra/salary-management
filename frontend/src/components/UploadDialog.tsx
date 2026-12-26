import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import LinearProgress from '@mui/material/LinearProgress'
import Typography from '@mui/material/Typography'
import { type ChangeEvent, useState } from 'react'
import { useUploadEmployees } from '../api/hooks'
import type { ImportReport } from '../api/types'
import { count } from '../format'
import { ErrorMessage } from './Feedback'

export function UploadDialog({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const upload = useUploadEmployees()
  const report = upload.data

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0]
    // Clearing the input lets the same file be chosen again after it has been corrected.
    event.target.value = ''
    if (!chosen) return
    setFile(chosen)
    upload.mutate({ file: chosen, save: false })
  }

  const changes = report ? report.added + report.updated : 0
  const canSave = report && !report.saved && report.error_count === 0 && changes > 0

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Upload employees</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        <Typography>
          The file must use the same columns as the sample file. It also explains each column and lists the allowed values.
        </Typography>
        <Button href="/api/v1/employee_imports/sample" startIcon={<DownloadIcon />} sx={{ justifySelf: 'start' }}>Download sample file</Button>
        <Typography component="ul" variant="body2" color="text.secondary" sx={{ m: 0, pl: 2.5 }}>
          <li>To add people, leave the employee code empty.</li>
          <li>To change people, export them to Excel, edit the file and upload it here.</li>
        </Typography>
        {!report?.saved && (
          <Button component="label" variant="outlined" disabled={upload.isPending} sx={{ justifySelf: 'start' }}>
            {file ? 'Choose another file' : 'Choose .xlsx or .csv file'}
            <input type="file" accept=".xlsx,.csv" hidden aria-label="Employee file" onChange={choose} />
          </Button>
        )}
        {file && <Typography variant="body2" color="text.secondary">{file.name}</Typography>}
        {upload.isPending && <LinearProgress aria-label="Checking the file" />}
        {report && <Report report={report} />}
        <ErrorMessage error={upload.error} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{report?.saved ? 'Close' : 'Cancel'}</Button>
        {canSave && file && (
          <Button variant="contained" loading={upload.isPending} onClick={() => upload.mutate({ file, save: true })}>Save {count(changes)} changes</Button>
        )}
      </DialogActions>
    </Dialog>
  )
}

function Report({ report }: { report: ImportReport }) {
  if (report.error_count > 0) {
    return (
      <Alert severity="error" sx={{ maxHeight: 280, overflow: 'auto' }}>
        <strong>Nothing was saved. Fix {report.error_count === 1 ? 'this problem' : `these ${count(report.error_count)} problems`} and upload the file again.</strong>
        <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
          {report.errors.map(({ row, message }, index) => <li key={index}>{row ? `Row ${row}: ` : ''}{message}</li>)}
        </ul>
        {report.error_count > report.errors.length && `Showing the first ${report.errors.length}.`}
      </Alert>
    )
  }

  const summary = `${count(report.added)} added, ${count(report.updated)} updated (${count(report.salary_changes)} with a new salary), ${count(report.unchanged)} unchanged.`
  return report.saved
    ? <Alert severity="success">Saved: {summary}</Alert>
    : <Alert severity="info">Nothing is saved yet. This file means: {summary}</Alert>
}

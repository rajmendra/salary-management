import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'

type Props = { title: string; note?: string; action?: ReactNode; children: ReactNode }

export function Section({ title, note, action, children }: Props) {
  return (
    <Paper component="section" aria-label={title} sx={{ p: 3, minWidth: 0 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
        <div>
          <Typography variant="h2">{title}</Typography>
          {note && <Typography variant="body2" color="text.secondary">{note}</Typography>}
        </div>
        {action}
      </Box>
      {children}
    </Paper>
  )
}

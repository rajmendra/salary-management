import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

export function Loading() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
      <CircularProgress aria-label="Loading" />
    </Box>
  )
}

export function ErrorMessage({ error }: { error: Error | null }) {
  return error && <Alert severity="error" sx={{ my: 2 }}>{error.message}</Alert>
}

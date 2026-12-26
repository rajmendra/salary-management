import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type FormEvent, useState } from 'react'
import { useLogin } from '../api/hooks'
import { ErrorMessage } from '../components/Feedback'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useLogin()

  function submit(event: FormEvent) {
    event.preventDefault()
    login.mutate({ email, password })
  }

  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper component="form" onSubmit={submit} sx={{ width: '100%', maxWidth: 400, p: 4, display: 'grid', gap: 2 }}>
        <div>
          <Typography variant="h1">Salary Management</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>Log in to manage employees and pay.</Typography>
        </div>
        <TextField label="Email" type="email" autoComplete="username" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <ErrorMessage error={login.error} />
        <Button type="submit" variant="contained" size="large" loading={login.isPending}>Log in</Button>
      </Paper>
    </Box>
  )
}

import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { useLogout } from '../api/hooks'
import type { User } from '../api/types'

const LINKS = [
  { to: '/employees', name: 'Employees' },
  { to: '/insights', name: 'Insights' },
  { to: '/audit-log', name: 'Audit log' },
]

export function Layout({ user, children }: { user: User; children: ReactNode }) {
  const logout = useLogout()

  return (
    <>
      <AppBar position="sticky" elevation={0}>
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ gap: 1, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 650, mr: 2 }}>Salary Management</Typography>
            <Box component="nav" sx={{ display: 'flex', gap: 0.5, flexGrow: 1 }}>
              {LINKS.map(({ to, name }) => (
                <Button key={to} component={NavLink} to={to} color="inherit" sx={{ px: 1.5, '&.active': { bgcolor: 'rgb(255 255 255 / 0.16)' } }}>
                  {name}
                </Button>
              ))}
            </Box>
            <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>{user.name}</Typography>
            <Button color="inherit" onClick={() => logout.mutate()} loading={logout.isPending}>Log out</Button>
          </Toolbar>
        </Container>
      </AppBar>
      <Container component="main" maxWidth="xl" sx={{ py: 3 }}>{children}</Container>
    </>
  )
}

import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    primary: { main: '#1d5c57' },
    background: { default: '#f5f6f4', paper: '#ffffff' },
    text: { primary: '#1b2422', secondary: '#55615e' },
    divider: '#dde2df',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: "'Inter Variable', system-ui, sans-serif",
    h1: { fontSize: '1.625rem', fontWeight: 650, letterSpacing: '-0.015em' },
    h2: { fontSize: '1.0625rem', fontWeight: 650 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { defaultProps: { variant: 'outlined' } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 600, color: '#55615e', whiteSpace: 'nowrap' } } },
  },
})

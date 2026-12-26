import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router'
import { useDeleteEmployee, useEmployee } from '../api/hooks'
import { BankAccounts } from '../components/BankAccounts'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmployeeForm } from '../components/EmployeeForm'
import { ErrorMessage, Loading } from '../components/Feedback'
import { SalaryHistory } from '../components/SalaryHistory'
import { date, label, money } from '../format'

export function EmployeePage() {
  const { id = '' } = useParams()
  const { data: employee, error } = useEmployee(id)
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const remove = useDeleteEmployee()
  const navigate = useNavigate()

  if (error) return <ErrorMessage error={error} />
  if (!employee) return <Loading />

  const facts = [
    ['Annual salary', money(employee.salary, employee.currency)],
    ['Monthly, before tax', money(employee.monthly_salary, employee.currency)],
    ['Department', employee.department.name],
    ['Country', employee.country.name],
    ['Employment type', label(employee.employment_type)],
    ['Status', label(employee.status)],
    ['Hired', date(employee.hired_on)],
    ['Email', employee.email],
  ]

  return (
    <>
      <Link component={RouterLink} to="/employees" underline="hover">Employees</Link>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between', my: 2 }}>
        <div>
          <Typography variant="h1">{employee.full_name}</Typography>
          <Typography color="text.secondary">{employee.job_title.name}, {employee.employee_code}</Typography>
        </div>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button color="error" onClick={() => setDialog('delete')}>Delete</Button>
          <Button variant="contained" onClick={() => setDialog('edit')}>Edit</Button>
        </Box>
      </Box>

      <Paper component="dl" sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 3, p: 3, m: 0 }}>
        {facts.map(([name, value]) => (
          <Box key={name} sx={{ minWidth: 0 }}>
            <Typography component="dt" variant="body2" color="text.secondary">{name}</Typography>
            <Typography component="dd" sx={{ m: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{value}</Typography>
          </Box>
        ))}
      </Paper>

      <Box sx={{ display: 'grid', gap: 2, mt: 2 }}>
        <SalaryHistory changes={employee.salary_changes} />
        <BankAccounts employee={employee} />
      </Box>

      {dialog === 'edit' && <EmployeeForm employee={employee} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && (
        <ConfirmDialog
          title={`Delete ${employee.full_name}?`} action="Delete" busy={remove.isPending} error={remove.error} onClose={() => setDialog(null)}
          onConfirm={() => remove.mutate(employee.id, { onSuccess: () => navigate('/employees') })}
        >
          This removes the employee for good. If they have left the company, set their status to inactive instead.
        </ConfirmDialog>
      )}
    </>
  )
}

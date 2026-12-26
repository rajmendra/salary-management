import { Navigate, Route, Routes } from 'react-router'
import { useCurrentUser } from './api/hooks'
import { Layout } from './components/Layout'
import { ErrorMessage, Loading } from './components/Feedback'
import { AuditLogPage } from './pages/AuditLogPage'
import { EmployeePage } from './pages/EmployeePage'
import { EmployeesPage } from './pages/EmployeesPage'
import { InsightsPage } from './pages/InsightsPage'
import { LoginPage } from './pages/LoginPage'

export default function App() {
  const { data: user, isPending, error } = useCurrentUser()

  if (isPending) return <Loading />
  if (error) return <ErrorMessage error={error} />
  if (!user) return <LoginPage />

  return (
    <Layout user={user}>
      <Routes>
        <Route path="/employees" element={<EmployeesPage />} />
        <Route path="/employees/:id" element={<EmployeePage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/audit-log" element={<AuditLogPage />} />
        <Route path="*" element={<Navigate to="/employees" replace />} />
      </Routes>
    </Layout>
  )
}

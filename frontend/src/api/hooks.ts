import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, download, request, withQuery } from './client'
import type {
  AuditLog, BankAccount, BankAccountInput, CountrySummary, EmployeeDetail, EmployeeInput, EmployeePage, EmployeeQuery, GroupFigures, ImportReport,
  Option, Outlier, OverdueReview, Overview, RaisePreview, ReferenceData, User,
} from './types'

export function useCurrentUser() {
  return useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      try {
        return (await request<{ user: User }>('GET', '/session')).user
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    staleTime: Infinity,
  })
}

export function useLogin() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: { email: string; password: string }) => request<{ user: User }>('POST', '/session', input),
    onSuccess: ({ user }) => client.setQueryData(['session'], user),
  })
}

export function useLogout() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => request('DELETE', '/session'),
    onSuccess: () => {
      // Salary data must not stay in memory for the next person.
      client.setQueryData(['session'], null)
      client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'session' })
    },
  })
}

export const useReferenceData = () =>
  useQuery({ queryKey: ['reference'], queryFn: () => request<ReferenceData>('GET', '/reference_data'), staleTime: Infinity })

export const useEmployees = (query: EmployeeQuery) =>
  useQuery({
    queryKey: ['employees', 'list', query],
    queryFn: () => request<EmployeePage>('GET', withQuery('/employees', query)),
    placeholderData: keepPreviousData,
  })

export const useEmployee = (id: string) =>
  useQuery({
    queryKey: ['employees', 'detail', id],
    queryFn: async () => (await request<{ employee: EmployeeDetail }>('GET', `/employees/${id}`)).employee,
  })

// Any change to an employee can move the lists and the insights, so both are loaded again.
export function useRefreshSalaryData() {
  const client = useQueryClient()
  return () => {
    // Forget pages that are not open, so they never show old pay for a moment before refreshing.
    client.removeQueries({ queryKey: ['insights'], type: 'inactive' })
    client.removeQueries({ queryKey: ['employees'], type: 'inactive' })
    return client.invalidateQueries({ queryKey: ['employees'] })
  }
}

export function useSaveEmployee(id?: number) {
  const refresh = useRefreshSalaryData()
  return useMutation({
    mutationFn: (body: { employee: EmployeeInput; salary_change_reason?: string }) =>
      request<{ employee: EmployeeDetail }>(id ? 'PATCH' : 'POST', id ? `/employees/${id}` : '/employees', body),
    onSuccess: refresh,
  })
}

export function useDeleteEmployee() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => request('DELETE', `/employees/${id}`),
    onSuccess: async (_, id) => {
      // Mark it as gone without loading it again: its page is still open for a moment.
      await client.invalidateQueries({ queryKey: ['employees', 'detail', String(id)], refetchType: 'none' })
      await client.invalidateQueries({ queryKey: ['employees', 'list'] })
      await client.invalidateQueries({ queryKey: ['insights'] })
    },
  })
}

export const useCountryHeadcounts = () =>
  useQuery({
    queryKey: ['insights', 'countries'],
    queryFn: async () =>
      (await request<{ countries: (Option & { currency: string; headcount: number })[] }>('GET', '/insights/countries')).countries,
  })

// Undefined means every country.
function useInsight<T>(countryId: number | undefined, name: string) {
  return useQuery({
    queryKey: ['insights', countryId ?? 'all', name],
    queryFn: () => request<T>('GET', countryId ? `/insights/countries/${countryId}/${name}` : `/insights/${name}`),
  })
}

export const useOverview = () => useInsight<Overview>(undefined, 'overview')
export const useCountrySummary = (id: number) => useInsight<CountrySummary>(id, 'summary')
export const useJobTitleFigures = (id: number) => useInsight<{ currency: string; job_titles: GroupFigures[] }>(id, 'job_titles')
export const useOutliers = (id?: number) => useInsight<{ total: number; employees: Outlier[] }>(id, 'outliers')
export const useOverdueReviews = (id?: number) => useInsight<{ total: number; employees: OverdueReview[] }>(id, 'overdue_reviews')

type RaiseInput = { filters: EmployeeQuery; percent: string; reason: string }

export const usePreviewRaise = () =>
  useMutation({ mutationFn: (input: RaiseInput) => request<RaisePreview>('POST', '/salary_raises', input) })

export function useApplyRaise() {
  const refresh = useRefreshSalaryData()
  return useMutation({
    mutationFn: (input: RaiseInput & { expected_headcount: number }) => request<{ headcount: number }>('POST', '/salary_raises', input),
    onSuccess: refresh,
  })
}

export function useUploadEmployees() {
  const refresh = useRefreshSalaryData()
  return useMutation({
    mutationFn: ({ file, save }: { file: File; save: boolean }) => {
      const form = new FormData()
      form.append('file', file)
      form.append('save', String(save))
      return request<ImportReport>('POST', '/employee_imports', form)
    },
    onSuccess: (report) => (report.saved ? refresh() : undefined),
  })
}

type BankAccounts = { bank_accounts: BankAccount[] }

export const useBankAccounts = (employeeId: number) =>
  useQuery({
    queryKey: ['bank-accounts', employeeId],
    queryFn: async () => (await request<BankAccounts>('GET', `/employees/${employeeId}/bank_accounts`)).bank_accounts,
  })

export function useAddBankAccount(employeeId: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (bank_account: BankAccountInput) => request<BankAccounts>('POST', `/employees/${employeeId}/bank_accounts`, { bank_account }),
    onSuccess: ({ bank_accounts }) => client.setQueryData(['bank-accounts', employeeId], bank_accounts),
  })
}

export const useAuditLog = (query: { user_id?: string; action_name?: string; page?: number }) =>
  useQuery({
    queryKey: ['audit', query],
    queryFn: () => request<AuditLog>('GET', withQuery('/audit_events', query)),
    placeholderData: keepPreviousData,
    // Always load the newest entries when the page opens.
    staleTime: 0,
  })

export const useExportEmployees = () =>
  useMutation({
    mutationFn: (query: EmployeeQuery) =>
      download(withQuery('/employees/export', { ...query, page: undefined, per_page: undefined }), `employees-${new Date().toISOString().slice(0, 10)}.xlsx`),
  })

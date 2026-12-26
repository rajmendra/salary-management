import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, request, withQuery } from './client'
import type {
  CountrySummary, EmployeeDetail, EmployeeInput, EmployeePage, EmployeeQuery, GroupFigures, Option, Outlier, ReferenceData, User,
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

// Any change to an employee can move the lists and the insights, so both are refetched.
export function useRefreshSalaryData() {
  const client = useQueryClient()
  return () =>
    Promise.all([client.invalidateQueries({ queryKey: ['employees'] }), client.invalidateQueries({ queryKey: ['insights'] })])
}

export function useSaveEmployee(id?: number) {
  const refresh = useRefreshSalaryData()
  return useMutation({
    mutationFn: (employee: EmployeeInput) =>
      request<{ employee: EmployeeDetail }>(id ? 'PATCH' : 'POST', id ? `/employees/${id}` : '/employees', { employee }),
    onSuccess: refresh,
  })
}

export function useDeleteEmployee() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => request('DELETE', `/employees/${id}`),
    onSuccess: async (_, id) => {
      client.removeQueries({ queryKey: ['employees', 'detail', String(id)] })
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

function useInsight<T>(countryId: number | undefined, name: string) {
  return useQuery({
    queryKey: ['insights', countryId, name],
    queryFn: () => request<T>('GET', `/insights/countries/${countryId}/${name}`),
    enabled: countryId !== undefined,
  })
}

export const useCountrySummary = (id?: number) => useInsight<CountrySummary>(id, 'summary')
export const useJobTitleFigures = (id?: number) => useInsight<{ currency: string; job_titles: GroupFigures[] }>(id, 'job_titles')
export const useOutliers = (id?: number) => useInsight<{ currency: string; total: number; employees: Outlier[] }>(id, 'outliers')

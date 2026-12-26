export type Option = { id: number; name: string }
export type Country = Option & { code: string; currency_code: string }

export type User = { name: string; email: string }

export type ReferenceData = {
  countries: Country[]
  departments: Option[]
  job_titles: Option[]
  employment_types: string[]
  statuses: string[]
}

export type Employee = {
  id: number
  employee_code: string
  full_name: string
  email: string
  employment_type: string
  status: string
  hired_on: string
  salary: string
  currency: string
  country: Option
  department: Option
  job_title: Option
}

export type SalaryChange = {
  id: number
  old_salary: string
  new_salary: string
  old_currency: string
  new_currency: string
  reason: string
  created_at: string
  changed_by: string | null
}

export type EmployeeDetail = Employee & { monthly_salary: string; salary_changes: SalaryChange[] }

export type EmployeeInput = {
  full_name: string
  email: string
  country_id: number | ''
  department_id: number | ''
  job_title_id: number | ''
  salary: string
  employment_type: string
  status: string
  hired_on: string
}

export type EmployeeQuery = {
  q?: string
  country_id?: string
  department_id?: string
  job_title_id?: string
  status?: string
  sort?: string
  direction?: string
  page?: number
  per_page?: number
}

export type EmployeePage = { employees: Employee[]; meta: { total: number; page: number; per_page: number } }

export type Figures = {
  headcount: number
  minimum: string | null
  maximum: string | null
  average: string | null
  median: string | null
  monthly_cost: string | null
}

export type GroupFigures = Option & Figures
export type CountryFigures = GroupFigures & { currency: string }
export type Overview = { countries: CountryFigures[]; departments: (Option & { headcount: number })[] }
export type Bucket = { from: string; to: string; headcount: number }

export type CountrySummary = {
  currency: string
  summary: Figures
  distribution: Bucket[]
  departments: GroupFigures[]
}

export type Outlier = {
  id: number
  full_name: string
  job_title: string
  country: string
  currency: string
  salary: string
  median: string
  percent_from_median: number
}

export type OverdueReview = {
  id: number
  full_name: string
  job_title: string
  country: string
  currency: string
  salary: string
  unchanged_since: string
}

export type RaisePreview = { headcount: number; inactive: number; totals: { currency: string; headcount: number; before: string; after: string }[] }

export type ImportReport = {
  saved: boolean
  added: number
  updated: number
  unchanged: number
  salary_changes: number
  error_count: number
  errors: { row: number | null; message: string }[]
}

export type BankAccount = {
  id: number
  holder_name: string
  bank_name: string
  bank_code: string
  last_four: string
  active: boolean
  created_at: string
  added_by: string | null
}

export type BankAccountInput = { holder_name: string; bank_name: string; bank_code: string; account_number: string }

export type AuditEvent = {
  id: number
  user_name: string
  action: string
  employee_id: number | null
  employee_name: string | null
  details: AuditDetails
  ip_address: string | null
  created_at: string
}

export type AuditDetails = {
  changes?: Record<string, [string | null, string | null]>
  currencies?: [string, string]
  record?: Record<string, string | null>
  filters?: Record<string, string>
  headcount?: number
  percent?: string
  reason?: string
  file?: string
  added?: number
  updated?: number
  salary_changes?: number
  bank?: string
  last_four?: string
  currency?: string
  code?: string
}

export type AuditLog = {
  audit_events: AuditEvent[]
  meta: { total: number; page: number; per_page: number }
  users: Option[]
  actions: string[]
}

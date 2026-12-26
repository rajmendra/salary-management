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

export type EmployeeDetail = Employee & { monthly_salary: string }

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
  salary: string
  median: string
  percent_from_median: number
}

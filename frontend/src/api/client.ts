export type FieldErrors = Record<string, string[]>

export class ApiError extends Error {
  readonly status: number
  readonly fields: FieldErrors

  constructor(message: string, status: number, fields: FieldErrors = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

type Query = Record<string, string | number | undefined>

export function withQuery(path: string, query: Query = {}): string {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== '')
  const text = new URLSearchParams(entries.map(([key, value]) => [key, String(value)])).toString()
  return text ? `${path}?${text}` : path
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isFile = body instanceof FormData
  const response = await fetch(`/api/v1${path}`, {
    method,
    // The API refuses changes without this header. It protects against forged requests.
    headers: { 'X-Requested-With': 'XMLHttpRequest', ...(body && !isFile ? { 'Content-Type': 'application/json' } : {}) },
    body: isFile ? body : body ? JSON.stringify(body) : undefined,
  })
  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(data.error ?? 'Something went wrong. Please try again.', response.status, data.fields)
  }
  return data as T
}

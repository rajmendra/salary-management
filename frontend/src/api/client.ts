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
  if (!response.ok) throw await toError(response)
  return response.status === 204 ? (undefined as T) : response.json()
}

async function toError(response: Response): Promise<ApiError> {
  const data = await response.json().catch(() => ({}))
  return new ApiError(data.error ?? 'Something went wrong. Please try again.', response.status, data.fields)
}

// Saves a file from the API. A plain link would show raw error text if the API refused.
export async function download(path: string, fileName: string): Promise<void> {
  const response = await fetch(`/api/v1${path}`, { headers: { 'X-Requested-With': 'XMLHttpRequest' } })
  if (!response.ok) throw await toError(response)

  const link = document.createElement('a')
  link.href = URL.createObjectURL(await response.blob())
  link.download = fileName
  link.click()
  URL.revokeObjectURL(link.href)
}

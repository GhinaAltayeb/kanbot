import axios from 'axios'
import type { ApiErrorBody, ErrorCode } from '@/types/api'

export const AUTH_TOKEN_KEY = 'kanbot-token'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

type ApiErrorDetail = NonNullable<ApiErrorBody['error']['details']>[number]

const apiClient = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
})

export class ApiError extends Error {
  readonly status: number
  readonly code: ErrorCode | 'NETWORK_ERROR'
  readonly details: ApiErrorDetail[]

  constructor(
    status: number,
    code: ErrorCode | 'NETWORK_ERROR',
    message: string,
    details: ApiErrorDetail[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

export async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
): Promise<T> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)

  try {
    const response = await apiClient.request<T>({
      method,
      url: path,
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      ...(body === undefined ? {} : { data: body }),
    })

    if (response.status === 204) {
      return undefined as T
    }

    return response.data
  } catch (error) {
    if (!axios.isAxiosError<ApiErrorBody>(error)) {
      throw error
    }

    if (!error.response) {
      throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Is it running?')
    }

    const { status, data } = error.response
    const { error: apiError } = data

    if (status === 401 && path !== '/auth/login') {
      unauthorizedHandler?.()
    }

    throw new ApiError(status, apiError.code, apiError.message, apiError.details ?? [])
  }
}

export function fieldErrors(error: ApiError): Record<string, string> {
  return Object.fromEntries(error.details.map(({ path, message }) => [path, message]))
}

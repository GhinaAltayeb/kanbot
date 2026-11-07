import { isRouteErrorResponse } from 'react-router'

export function getSafeTechnicalMessage(error: unknown): string | null {
  if (error instanceof Error) {
    const message = `${error.name}: ${error.message}`
      .replace(/\bBearer\s+\S+/gi, 'Bearer [redacted]')
      .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, '[redacted token]')
      .replace(
        /\b((?:access|refresh|id)?[_-]?(?:token|secret|password|api[_-]?key|authorization|credential))(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
        '$1$2[redacted]',
      )
      .replace(
        /([?&](?:access_token|refresh_token|token|api_key|key|secret)=)[^&#\s]*/gi,
        '$1[redacted]',
      )

    return message.slice(0, 500)
  }

  if (isRouteErrorResponse(error)) {
    return `Route error ${error.status}`
  }

  return null
}

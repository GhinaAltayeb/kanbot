export function resolveRedirectTarget(target: string | null | undefined) {
  if (!target) {
    return '/projects'
  }

  const url = new URL(target, window.location.origin)
  return url.origin === window.location.origin
    ? `${url.pathname}${url.search}${url.hash}`
    : '/projects'
}

// Strips the `Domain` attribute from a `Set-Cookie` header value so the browser
// scopes the cookie to the host that set it (the same-origin Next.js BFF host,
// e.g. Vercel) instead of the Express backend's own domain.
export function stripCookieDomain(setCookieHeader: string): string {
  return setCookieHeader
    .split(';')
    .map((part) => part.trim())
    .filter((part) => !/^domain=/i.test(part))
    .join('; ')
}

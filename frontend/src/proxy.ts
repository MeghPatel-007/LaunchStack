import { NextResponse, type NextRequest } from 'next/server'
import { API_URL } from '@/lib/config'
import { stripCookieDomain } from './lib/authBffCookie'

const CACHE_TTL_MS = 30_000
const MAX_CACHE_ENTRIES = 500

const meCache = new Map<string, { userId: number; expiresAt: number }>()

function redirectToSignIn(request: NextRequest) {
  const redirect = NextResponse.redirect(new URL('/auth/sign-in', request.url))
  redirect.cookies.delete('token')
  return redirect
}

async function currentUserId(token: string, cookieHeader: string) {
  const cached = meCache.get(token)
  if (cached && cached.expiresAt > Date.now()) return cached.userId

  const response = await fetch(`${API_URL}/auth/me`, {
    headers: { cookie: cookieHeader },
    cache: 'no-store',
    signal: AbortSignal.timeout(3000),
  })

  if (!response.ok) {
    meCache.delete(token)
    return null
  }

  const { userId } = await response.json()
  if (meCache.size >= MAX_CACHE_ENTRIES) meCache.clear()
  meCache.set(token, { userId, expiresAt: Date.now() + CACHE_TTL_MS })
  return userId
}

function isHopByHop(header: string) {
  return [
    'connection',
    'keep-alive',
    'proxy-authenticate',
    'proxy-authorization',
    'te',
    'trailer',
    'transfer-encoding',
    'upgrade',
  ].includes(header.toLowerCase())
}

// Same-origin auth BFF: forwards Express-only auth API endpoints to the
// backend and returns the upstream response on this origin so the `token`
// cookie (Set-Cookie) is set on the Vercel domain instead of Render's.
export async function proxyAuth(request: NextRequest): Promise<Response> {
  const url = new URL(request.nextUrl.pathname + request.nextUrl.search, API_URL)

  const headers: Record<string, string> = {}
  const origin = request.headers.get('origin')
  if (origin) headers.origin = origin
  const cookie = request.headers.get('cookie')
  if (cookie) headers.cookie = cookie
  const contentType = request.headers.get('content-type')
  if (contentType) headers['content-type'] = contentType

  // Buffer the body: Node's fetch requires `duplex: 'half'` for streamed
  // bodies, and auth payloads are tiny JSON (login/register/logout).
  const body =
    request.method === 'GET' || request.method === 'HEAD'
      ? null
      : await request.arrayBuffer()

  const response = await fetch(url.toString(), {
    method: request.method,
    headers,
    body,
    redirect: 'manual',
  })

  const responseHeaders = new Headers()
  for (const [key, value] of response.headers.entries()) {
    const lower = key.toLowerCase()
    if (lower === 'set-cookie') {
      // Express sets the cookie on its own domain. Strip Domain= so the
      // browser keeps it on this same-origin host instead.
      responseHeaders.append('set-cookie', stripCookieDomain(value))
      continue
    }
    if (isHopByHop(lower) || lower === 'host' || lower === 'content-length') {
      continue
    }
    responseHeaders.append(key, value)
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  })
}

export async function dashboard(request: NextRequest) {
  const token = request.cookies.get('token')?.value
  if (!token) return redirectToSignIn(request)

  try {
    const userId = await currentUserId(
      token,
      request.headers.get('cookie') ?? '',
    )
    if (userId === null) return redirectToSignIn(request)

    const dashboardId = Number(request.nextUrl.pathname.split('/')[2])

    // Invalid id or another user's dashboard: send to the signed-in user's own
    if (dashboardId !== userId) {
      return NextResponse.redirect(new URL(`/dashboard/${userId}`, request.url))
    }

    return NextResponse.next()
  } catch (error) {
    console.error('Dashboard authentication error:', error)

    // Backend unavailable: fail closed
    return NextResponse.json(
      { error: 'Authentication service unavailable' },
      { status: 503 },
    )
  }
}

// Express-only auth API endpoints. Everything else under /auth (sign-in,
// sign-up, error pages) is served by Next.js normally.
const AUTH_API_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/logout', '/auth/me']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === '/auth' || pathname.startsWith('/auth/')) {
    if (AUTH_API_ENDPOINTS.includes(pathname)) {
      return proxyAuth(request)
    }
    return NextResponse.next()
  }

  if (pathname.startsWith('/dashboard/')) {
    return dashboard(request)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/auth/:path*', '/dashboard/:path*'],
}

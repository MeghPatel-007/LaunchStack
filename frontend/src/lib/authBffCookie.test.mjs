import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stripCookieDomain } from './authBffCookie.ts'

test('stripCookieDomain strips the Domain attribute so the cookie stays on the same origin', () => {
  const input =
    'token=abc123; Path=/; Domain=.example.com; HttpOnly; Secure; SameSite=None; Max-Age=86400'
  const output = stripCookieDomain(input)

  assert.equal(
    output,
    'token=abc123; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=86400',
  )
  assert.match(output, /^token=abc123;/)
  assert.equal(output.includes('Domain'), false)
})

test('stripCookieDomain matches Domain case-insensitively', () => {
  assert.equal(stripCookieDomain('token=x; Domain=EXAMPLE.COM; Path=/'), 'token=x; Path=/')
  assert.equal(stripCookieDomain('token=x; domain=example.com; Path=/'), 'token=x; Path=/')
})

test('stripCookieDomain keeps cookies that have no Domain attribute unchanged', () => {
  const input = 'token=x; Path=/; HttpOnly'
  assert.equal(stripCookieDomain(input), input)
})

test('stripCookieDomain preserves clear-cookie Set-Cookie headers (logout)', () => {
  const input =
    'token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly'
  assert.equal(stripCookieDomain(input), input)
})

test('stripCookieDomain on an empty header returns an empty string', () => {
  assert.equal(stripCookieDomain(''), '')
})

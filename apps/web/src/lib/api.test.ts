import { describe, expect, it } from 'vitest'
import { ApiError, loginRedirect, shouldRetry } from './api'

describe('loginRedirect', () => {
  const live = { pathname: '/live', search: '?unit=DT-101' }

  it('401 di control room ke login, halaman asal ikut di next', () => {
    expect(loginRedirect(401, '/api/units', live)).toBe('/login?next=%2Flive%3Funit%3DDT-101')
  })

  it('selain 401, form login, API tablet, dan halaman tablet atau login tidak dialihkan', () => {
    expect(loginRedirect(403, '/api/units', live)).toBeNull()
    expect(loginRedirect(401, '/api/auth/login', live)).toBeNull()
    expect(loginRedirect(401, '/api/tablet/state', live)).toBeNull()
    expect(loginRedirect(401, '/api/units', { pathname: '/tablet', search: '' })).toBeNull()
    expect(loginRedirect(401, '/api/units', { pathname: '/login', search: '' })).toBeNull()
  })
})

describe('shouldRetry', () => {
  it('putus jaringan (status 0) dan 5xx dicoba lagi sampai 2x', () => {
    for (const status of [0, 500, 503]) {
      const err = new ApiError(status, 'X', 'x')
      expect(shouldRetry(0, err)).toBe(true)
      expect(shouldRetry(1, err)).toBe(true)
      expect(shouldRetry(2, err)).toBe(false)
    }
  })

  it('error non-API (fetch statis gagal) dicoba lagi', () => {
    expect(shouldRetry(0, new TypeError('Failed to fetch'))).toBe(true)
  })

  it('4xx asli tidak dicoba lagi', () => {
    for (const status of [400, 401, 403, 404, 409])
      expect(shouldRetry(0, new ApiError(status, 'X', 'x'))).toBe(false)
  })
})

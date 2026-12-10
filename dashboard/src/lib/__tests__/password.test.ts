import { describe, expect, it } from 'vitest'
import { passwordProblem, resetEmailProblem } from '../password'

describe('passwordProblem', () => {
  it('accepts a matching password of 6 or more characters', () => {
    expect(passwordProblem('secret1', 'secret1')).toBeNull()
  })

  it('rejects a short password', () => {
    expect(passwordProblem('abc', 'abc')).toMatch(/at least 6/)
  })

  it('rejects two different passwords', () => {
    expect(passwordProblem('secret1', 'secret2')).toMatch(/don't match/)
  })
})

describe('resetEmailProblem', () => {
  it('explains the email rate limit', () => {
    expect(resetEmailProblem('email rate limit exceeded')).toMatch(/Wait a few minutes/)
  })

  it('falls back to a general message', () => {
    expect(resetEmailProblem('boom')).toMatch(/Couldn't send/)
  })
})

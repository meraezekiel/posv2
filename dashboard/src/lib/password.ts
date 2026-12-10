/** What is wrong with a new password, or null when it is fine to use. */
export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < 6) return 'Use a password of at least 6 characters.'
  if (password !== confirm) return "The two passwords don't match."
  return null
}

/** Friendly wording for the errors Supabase returns when sending a reset email. */
export function resetEmailProblem(message: string): string {
  if (/rate limit|too many/i.test(message)) return 'Too many emails sent just now. Wait a few minutes and try again.'
  return "Couldn't send the email. Check the address and try again."
}

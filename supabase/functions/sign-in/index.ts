import { admin, allowed, callerAddress, passwordSession, refuse, serve, text } from '../_shared/server.ts'

/** Signs a student in with a user ID, or with an email address if the ID was forgotten. */
serve(async (body, request) => {
  const login = text(body.login)
  const password = typeof body.password === 'string' ? body.password : ''
  if (!login || !password) return refuse('Enter your user ID and password')

  const isEmail = login.includes('@')
  const account = isEmail ? login.toLowerCase() : login.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const withinLimits = await allowed(`sign-in:${account}`, 10, '15 minutes') &&
    await allowed(`sign-in-from:${callerAddress(request)}`, 300, '15 minutes')
  if (!withinLimits) return refuse('Too many tries. Wait 15 minutes, then try again.', 429)

  let email: string | null = account
  if (!isEmail) {
    const { data, error } = await admin.rpc('email_for_user_code', { code: account })
    if (error) throw error
    email = data
  }
  // The same answer whether the ID or the password is wrong, so IDs cannot be guessed.
  const session = email && await passwordSession(email, password)
  return session ? Response.json(session) : refuse('The user ID or password is not right', 401)
})

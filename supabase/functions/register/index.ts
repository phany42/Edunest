import { admin, allowed, callerAddress, passwordSession, refuse, serve, text } from '../_shared/server.ts'

/** Creates a student account and signs the student in. */
serve(async (body, request) => {
  const fullName = text(body.full_name)
  const email = text(body.email).toLowerCase()
  const parentName = text(body.parent_name)
  const parentPhone = text(body.parent_phone).replace(/\D/g, '').replace(/^(0|91)(?=\d{10}$)/, '')
  const password = typeof body.password === 'string' ? body.password : ''

  if (fullName.length < 2 || fullName.length > 100) return refuse('Enter your full name')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return refuse('Enter a valid email address')
  if (parentName.length < 2 || parentName.length > 100) return refuse("Enter your parent's name")
  if (!/^[6-9]\d{9}$/.test(parentPhone)) return refuse("Enter your parent's 10-digit mobile number")
  if (password.length < 8) return refuse('Use a password with at least 8 characters')
  if (body.parent_agreed !== true) return refuse('Ask your parent to agree before you register')

  // Generous, because a whole school can share one address.
  if (!await allowed(`register:${callerAddress(request)}`, 100, '1 hour')) {
    return refuse('Too many accounts were created from this network. Try again in an hour.', 429)
  }

  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) {
    if (error.code === 'email_exists') return refuse('This email already has an account. Sign in instead.', 409)
    if (error.code === 'weak_password') return refuse('Choose a stronger password')
    throw error
  }

  const { data: userCode, error: studentError } = await admin.rpc('create_student', {
    new_id: data.user.id,
    full_name: fullName,
    parent_name: parentName,
    parent_phone: `91${parentPhone}`,
    class_level: text(body.class_level),
    board: text(body.board),
  })
  if (studentError) {
    // Without a student record the account is unusable, so the email is freed for another try.
    await admin.auth.admin.deleteUser(data.user.id)
    throw studentError
  }

  return Response.json({ user_code: userCode, session: await passwordSession(email, password) })
})

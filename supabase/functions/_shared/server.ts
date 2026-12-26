import { createClient } from 'npm:@supabase/supabase-js@2'

const url = Deno.env.get('SUPABASE_URL')!

/** Reads the project's key, falling back to the older name that some projects still use. */
function key(current: string, older: string): string {
  const keys = Deno.env.get(current)
  return keys ? JSON.parse(keys)['default'] : Deno.env.get(older)!
}

/** Has full access to the database, so it must never leave these functions. */
export const admin = createClient(url, key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
})

/** Signs in through Supabase Auth and returns its session, or null when the password is wrong. */
export async function passwordSession(email: string, password: string): Promise<unknown | null> {
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })
  if (response.ok) return await response.json()
  await response.body?.cancel()
  if (response.status === 400) return null
  throw new Error(`Sign-in failed with status ${response.status}`)
}

export async function allowed(attemptKey: string, maxTries: number, per: string): Promise<boolean> {
  const { data, error } = await admin.rpc('allow_attempt', { attempt_key: attemptKey, max_tries: maxTries, per })
  if (error) throw error
  return data
}

export const callerAddress = (request: Request) =>
  request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'

/** An answer the app can show as it is. */
export const refuse = (message: string, status = 400) => Response.json({ message }, { status })

/** Runs a POST handler that takes JSON, and hides internal errors from the caller. */
export function serve(handler: (body: Record<string, unknown>, request: Request) => Promise<Response>) {
  Deno.serve(async (request) => {
    // The website and the app call from other addresses. No cookies are used, so any origin may ask.
    const response = request.method === 'OPTIONS' ? new Response(null, { status: 204 }) : await answer(handler, request)
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Headers', 'authorization, apikey, content-type, x-client-info')
    return response
  })
}

async function answer(
  handler: (body: Record<string, unknown>, request: Request) => Promise<Response>,
  request: Request,
): Promise<Response> {
  if (request.method !== 'POST') return refuse('Use POST', 405)
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return refuse('The request was not valid JSON')
  }
  if (typeof body !== 'object' || body === null) return refuse('The request was not valid JSON')
  try {
    return await handler(body as Record<string, unknown>, request)
  } catch (error) {
    console.error(error)
    return refuse('Something went wrong on our side. Try again in a few minutes.', 500)
  }
}

export const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

import { refuse, serve } from './server.ts'

/** Sends one mail through Resend. MAIL_URL is only set in tests. */
export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const [url, key, from] = ['MAIL_URL', 'MAIL_KEY', 'MAIL_FROM'].map((name) => Deno.env.get(name))
  if (!key || !from) throw new Error('MAIL_KEY and MAIL_FROM are not set')
  const send = () =>
    fetch(url || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text }),
    })
  let response = await send()
  if (response.status === 429) {
    await response.body?.cancel()
    await new Promise((resolve) => setTimeout(resolve, 1_000))
    response = await send()
  }
  await response.body?.cancel()
  if (!response.ok) throw new Error(`The mail service answered ${response.status}`)
}

/** The address of the website, with no slash at the end, for links in mails. */
export const site = () => (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '')

/**
 * Runs a job that only the database's own schedule may start. It sends the SCHEDULE_KEY, which opens nothing else.
 * Without that key in the project, nobody can start it.
 */
export function serveSchedule(job: () => Promise<{ sent: number; failed: number }>) {
  serve(async (_, request) => {
    const key = Deno.env.get('SCHEDULE_KEY')
    if (!key || request.headers.get('x-schedule-key') !== key) return refuse('Not allowed', 401)
    return Response.json(await job())
  })
}

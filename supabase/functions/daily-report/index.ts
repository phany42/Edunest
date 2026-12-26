import { sendMail, serveSchedule, site } from '../_shared/mail.ts'
import { admin } from '../_shared/server.ts'
import { firstName, todayInWords } from '../_shared/words.ts'

type Mail = {
  parent_id: string
  student_id: string
  day: string
  email: string
  name: string
  report: { studied_ms: number; lessons: string[]; right: number; answered: number }
}

/** Mails each parent who asked for it how their child's day went. A mail that fails waits for the next run. */
serveSchedule(async () => {
  const failed: Mail[] = []
  let sent = 0
  while (true) {
    // Taken first and given back on failure, so that two runs at once never send the same report.
    const { data, error } = await admin.rpc('take_report_mails')
    if (error) throw error
    const mails = data as Mail[]
    if (mails.length === 0) break
    for (const mail of mails) {
      try {
        await send(mail)
        sent++
      } catch (reason) {
        console.error('A report was not sent:', reason)
        failed.push(mail)
      }
    }
  }
  for (const { parent_id, student_id, day } of failed) {
    const { error } = await admin.from('report_deliveries').delete().match({ parent_id, student_id, day })
    if (error) throw error
  }
  return { sent, failed: failed.length }
})

function send({ email, name, report }: Mail) {
  const sentence = todayInWords(firstName(name), { studiedMs: report.studied_ms, lessons: report.lessons })
  const text = [
    `${sentence}.`,
    report.lessons.length > 0 && `Finished: ${report.lessons.join(', ')}.`,
    report.answered > 0 && `Quiz answers right: ${report.right} of ${report.answered}.`,
    `The whole report: ${site()}/#/parent`,
    'You get this because you asked for it in the EduNest parent portal. To stop it, sign in there and remove your email address.',
  ].filter(Boolean).join('\n\n')
  return sendMail(email, sentence, text)
}

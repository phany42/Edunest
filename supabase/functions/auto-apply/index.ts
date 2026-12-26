import { letterFor } from '../_shared/letter.ts'
import { sendMail, serveSchedule, site } from '../_shared/mail.ts'
import { admin } from '../_shared/server.ts'

type Application = {
  student_id: string
  opportunity_id: string
  name: string
  email: string
  cv: Parameters<typeof letterFor>[1]
  title: string
  organisation: string
  apply_email: string
}

/** Applies for internships whose employer agreed to it, for the students who switched this on. */
serveSchedule(async () => {
  const failed: Application[] = []
  let sent = 0
  while (true) {
    // Taken first and given back on failure, so that an employer never gets the same letter twice.
    const { data, error } = await admin.rpc('take_auto_applications')
    if (error) throw error
    const applications = data as Application[]
    if (applications.length === 0) break
    for (const application of applications) {
      const letter = letterFor(application.name, application.cv, application, application.email)
      try {
        await sendMail(application.apply_email, `Application from ${application.name}: ${application.title}`, letter)
      } catch (reason) {
        console.error('An application was not sent:', reason)
        failed.push(application)
        continue
      }
      sent++
      await tellStudent(application, letter)
    }
  }
  for (const { student_id, opportunity_id } of failed) {
    const { error } = await admin.from('auto_applications').delete().match({ student_id, opportunity_id })
    if (error) throw error
  }
  return { sent, failed: failed.length }
})

/** The letter is already on its way, so a problem here is only logged. */
async function tellStudent({ student_id, opportunity_id, email, title, organisation }: Application, letter: string) {
  const { error } = await admin
    .from('applications')
    .upsert({ student_id, opportunity_id, status: 'applied', sent_by_edunest: true }, { ignoreDuplicates: true })
  if (error) console.error('An application was sent but not listed:', error)
  const text = [
    `EduNest sent this letter to ${organisation} for you:`,
    letter,
    `See your applications: ${site()}/#/career/applications`,
    'To stop this, open Internships in EduNest and switch off "Apply for me by email".',
  ].join('\n\n')
  try {
    await sendMail(email, `You applied: ${title}`, text)
  } catch (reason) {
    console.error('The student was not told about an application:', reason)
  }
}

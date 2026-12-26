// The website imports this file too, so it uses nothing from Deno.

type Profile = { headline: string; education: string; skills: string; projects: string; about: string }

/**
 * A short letter from what the student wrote. Whatever they left empty is not mentioned. `email` is for letters that
 * EduNest sends, so that the employer can answer the student.
 */
export function letterFor(name: string, cv: Profile, opening: { title: string; organisation: string }, email = ''): string {
  const line = (label: string, text: string) => (text.trim() ? `${label}: ${text.trim()}` : '')
  return [
    `To ${opening.organisation}`,
    `I am applying for: ${opening.title}.`,
    [`My name is ${name}.`, cv.headline.trim() && `I am: ${cv.headline.trim()}.`].filter(Boolean).join(' '),
    cv.about.trim(),
    [line('Education', cv.education), line('Skills', cv.skills), line('Projects', cv.projects)].filter(Boolean).join('\n'),
    line('You can write to me at', email),
    'Thank you for reading my application.',
    name,
  ]
    .filter(Boolean)
    .join('\n\n')
}

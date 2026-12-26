// Words that the website and the mails share. The website imports this file too, so it uses nothing from Deno.

/** 2 h 5 min, 40 min, or Less than 1 min. */
export function duration(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return ms > 0 ? 'Less than 1 min' : '0 min'
  const hours = Math.floor(minutes / 60)
  if (hours === 0) return `${minutes} min`
  return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export const firstName = (name: string) => name.split(' ')[0]

/** A student's day in one sentence, without a full stop. */
export function todayInWords(name: string, { studiedMs, lessons }: { studiedMs: number; lessons: string[] }): string {
  const finished = lessons.length > 0 && `finished ${count(lessons.length, 'lesson')}`
  if (studiedMs === 0) return finished ? `${name} ${finished} today` : `${name} has not studied on EduNest today`
  return `${name} studied for ${duration(studiedMs)} today${finished ? ` and ${finished}` : ''}`
}

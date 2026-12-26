import type { Cv, Opportunity } from "../platform/types";

/** A short letter from what the student wrote. Whatever they left empty is not mentioned. */
export function letterFor(name: string, cv: Cv, opening: Opportunity): string {
  const line = (label: string, text: string) => (text.trim() ? `${label}: ${text.trim()}` : "");
  return [
    `To ${opening.organisation}`,
    `I am applying for: ${opening.title}.`,
    [`My name is ${name}.`, cv.headline.trim() && `I am: ${cv.headline.trim()}.`].filter(Boolean).join(" "),
    cv.about.trim(),
    [line("Education", cv.education), line("Skills", cv.skills), line("Projects", cv.projects)].filter(Boolean).join("\n"),
    "Thank you for reading my application.",
    name,
  ]
    .filter(Boolean)
    .join("\n\n");
}

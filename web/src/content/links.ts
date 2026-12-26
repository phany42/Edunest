import type { LibraryLink, Opportunity } from "../platform/types";

// The same official links that the database starts with, for the practice version.
export const library: LibraryLink[] = [
  ["pdf", "NCERT textbooks", "Official textbooks for Classes 1 to 12.", "https://ncert.nic.in/textbook.php", "NCERT"],
  ["website", "DIKSHA", "School lessons matched to the curriculum, in many Indian languages.", "https://diksha.gov.in/", "Ministry of Education"],
  ["website", "SWAYAM", "Free online courses from Class 9 to postgraduate level.", "https://swayam.gov.in/", "Ministry of Education"],
  ["video", "NPTEL", "Engineering and science courses from the IITs and IISc.", "https://nptel.ac.in/", "NPTEL"],
  ["website", "National Digital Library of India", "Free learning resources from Indian institutions.", "https://ndl.iitkgp.ac.in/", "IIT Kharagpur"],
  ["video", "Khan Academy", "Free lessons and practice in maths and science.", "https://www.khanacademy.org/", "Khan Academy"],
].map(([kind, title, description, url, source]) => ({
  id: title,
  kind: kind as LibraryLink["kind"],
  level: null,
  subject: null,
  title,
  description,
  url,
  source,
  checkedOn: "2026-12-26",
}));

export const opportunities: Opportunity[] = [
  {
    kind: "scholarship" as const,
    title: "National Scholarship Portal",
    organisation: "Government of India",
    eligibility: "Central and state scholarships. Check each scheme on the portal.",
    url: "https://scholarships.gov.in/",
  },
  {
    kind: "job" as const,
    title: "National Career Service",
    organisation: "Ministry of Labour and Employment",
    eligibility: "Jobs, job fairs and career guidance for all job seekers.",
    url: "https://www.ncs.gov.in/",
  },
  {
    kind: "internship" as const,
    title: "National Internship Portal",
    organisation: "AICTE, Ministry of Education",
    eligibility: "Government and private internships for students. Check each listing on the portal.",
    url: "https://internship.aicte-india.org/",
  },
].map((item) => ({ ...item, id: item.title, fee: "Free", deadline: null, checkedOn: "2026-12-26" }));

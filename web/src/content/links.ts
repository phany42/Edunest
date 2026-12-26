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

type Listed = Omit<Opportunity, "id" | "fee" | "checkedOn" | "publishedOn"> & { fee?: string; publishedOn?: string };
const nsp = "https://scholarships.gov.in/";

/** Added by the migration that also adds colleges. Run `npm run content` after a change. */
export const scholarships: Opportunity[] = (
  [
    {
      title: "PM-USP Central Sector Scholarship",
      organisation: "Ministry of Education",
      eligibility: "College students in the top 20 percent of their Class 12 board, with a family income up to ₹4.5 lakh. ₹12,000 a year at first.",
      deadline: "2026-12-31",
      url: nsp,
      region: "All India",
      stages: ["Degree"],
    },
    {
      title: "National Means-cum-Merit Scholarship",
      organisation: "Ministry of Education",
      eligibility: "For Classes 9 to 12 in government and aided schools, after a test in Class 8. Family income up to ₹3.5 lakh. ₹12,000 a year.",
      deadline: null,
      url: nsp,
      region: "All India",
      stages: ["School"],
    },
    {
      title: "PM YASASVI Top Class Education in Schools",
      organisation: "Ministry of Social Justice and Empowerment",
      eligibility: "School students from OBC, EBC and DNT families. Read the rules on the portal.",
      deadline: null,
      url: nsp,
      region: "All India",
      stages: ["School"],
    },
    {
      title: "AICTE Pragati Scholarship for girls",
      organisation: "AICTE",
      eligibility: "Girls in the first year of an approved technical degree or diploma, with a family income under ₹8 lakh. ₹50,000 a year.",
      deadline: null,
      url: nsp,
      region: "All India",
      stages: ["Diploma", "Degree"],
    },
    {
      title: "INSPIRE Scholarship",
      organisation: "Department of Science and Technology",
      eligibility: "Students of basic science degrees in the top 1 percent of their Class 12 board, or with a high JEE or NEET rank. ₹80,000 a year.",
      deadline: null,
      url: "https://online-inspire.gov.in/account/faq",
      region: "All India",
      stages: ["Degree"],
    },
    {
      title: "Jnanabhumi scholarships",
      organisation: "Government of Andhra Pradesh",
      eligibility: "Help with fees and living costs for students of Andhra Pradesh. Income and attendance rules apply, so read them on the site.",
      deadline: null,
      url: "https://jnanabhumi.ap.gov.in",
      region: "Andhra Pradesh",
      stages: ["School", "Diploma", "Degree"],
    },
    {
      title: "Telangana ePASS scholarships",
      organisation: "Government of Telangana",
      eligibility: "Scholarships before and after Class 10 for students of Telangana. Read who can apply on the site.",
      deadline: null,
      url: "https://telanganaepass.cgg.gov.in/",
      region: "Telangana",
      stages: ["School", "Diploma", "Degree"],
    },
  ] as Omit<Listed, "kind" | "sector">[]
).map((item) => listed({ ...item, kind: "scholarship", sector: null }));

/** Added by a migration of their own. Each was read on its official page on the day in `checkedOn`. */
export const jobs: Opportunity[] = [
  listed({
    kind: "job",
    sector: "government",
    title: "235 technical posts in Telangana",
    organisation: "Telangana Public Service Commission",
    eligibility: "Notification 08/G/MS/2026. Age 18 to 44. Read the notification for the education each post needs, and the fee.",
    deadline: "2027-01-20",
    url: "https://websitenew.tgpsc.gov.in/directRecruitment",
    region: "Telangana",
    stages: ["Diploma", "Graduate"],
    fee: "",
    publishedOn: "2026-12-23",
  }),
  listed({
    kind: "job",
    sector: "government",
    title: "Assistant Manager, Grade A",
    organisation: "NABARD",
    eligibility: "General, Rajbhasha, and protocol and security posts. Read the notification for the education needed, and the fee.",
    deadline: "2027-01-11",
    url: "https://ibpsreg.ibps.in/nabrdamdec26/",
    region: "All India",
    stages: ["Graduate"],
    fee: "",
    publishedOn: "2026-12-23",
  }),
];

export const opportunities: Opportunity[] = [
  ...jobs,
  ...scholarships,
  ...(
    [
      {
        kind: "scholarship",
        title: "National Scholarship Portal",
        organisation: "Government of India",
        eligibility: "Central and state scholarships. Check each scheme on the portal.",
        url: nsp,
      },
      {
        kind: "job",
        title: "National Career Service",
        organisation: "Ministry of Labour and Employment",
        eligibility: "Jobs, job fairs and career guidance for all job seekers.",
        url: "https://www.ncs.gov.in/",
      },
      {
        kind: "internship",
        title: "National Internship Portal",
        organisation: "AICTE, Ministry of Education",
        eligibility: "Government and private internships for students. Check each listing on the portal.",
        url: "https://internship.aicte-india.org/",
      },
    ] as const
  ).map((item) => listed({ ...item, deadline: null, region: "All India", sector: null, stages: [] })),
];

function listed(item: Listed): Opportunity {
  return { fee: "Free", publishedOn: "2026-12-26", ...item, id: item.title, checkedOn: "2026-12-26" };
}

import type { Stream } from "./suggest";

export type Degree = { name: string; years: number; leadsTo: string[] };
/** `checkedOn` is the day of the official page that was read. Exam dates are not kept here, because they change every year. */
export type Exam = { name: string; for: string; url: string; source: string; checkedOn: string };
export type Path = { subjects: string[]; degrees: Degree[]; exams: Exam[] };

const degree = (name: string, years: number, ...leadsTo: string[]): Degree => ({ name, years, leadsTo });

// Any student who has passed Class 12 can study these.
const commerce = [
  degree("B.Com.", 3, "Accounts", "Banking", "M.Com."),
  degree("BBA", 3, "Business and marketing", "MBA"),
];
const arts = [
  degree("B.A.", 3, "Government exams", "Teaching", "Journalism"),
  degree("B.A. LL.B.", 5, "Lawyer", "Judge", "Company lawyer"),
];
const engineering = [
  degree("B.Tech.", 4, "Engineer", "Software developer", "M.Tech."),
  degree("B.Arch.", 5, "Architect"),
  degree("B.Sc. in Maths, Physics or Chemistry", 3, "Teaching", "Research", "M.Sc."),
  degree("BCA", 3, "Software developer", "MCA"),
];
const life = [
  degree("MBBS", 5.5, "Doctor", "Specialist after an MD or MS"),
  degree("BDS", 5, "Dentist"),
  degree("B.Sc. Nursing", 4, "Nurse"),
  degree("B.Sc. Agriculture", 4, "Agriculture officer", "Farming business"),
  degree("B.Pharm.", 4, "Pharmacist", "Medicine industry"),
  degree("B.Sc. in Life Sciences", 3, "Laboratory work", "Research", "M.Sc."),
];

const jeeMain: Exam = {
  name: "JEE (Main)",
  for: "Engineering and architecture at NITs and other institutes, and the first step to the IITs",
  url: "https://jeemain.nta.nic.in/",
  source: "National Testing Agency",
  checkedOn: "2026-10-26",
};
const neet: Exam = {
  name: "NEET (UG)",
  for: "MBBS and other medical degrees in all of India",
  url: "https://neet.nta.nic.in/",
  source: "National Testing Agency",
  checkedOn: "2026-10-26",
};
const cuet: Exam = {
  name: "CUET (UG)",
  for: "Degrees at central universities and others that take part",
  url: "https://cuet.nta.nic.in/",
  source: "National Testing Agency",
  checkedOn: "2026-12-26",
};
const apEapcet: Exam = {
  name: "AP EAPCET",
  for: "Engineering, agriculture and pharmacy in Andhra Pradesh",
  url: "https://cets.apsche.ap.gov.in/",
  source: "Andhra Pradesh State Council of Higher Education",
  checkedOn: "2026-12-26",
};
const tgEapcet: Exam = {
  name: "TG EAPCET",
  for: "Engineering, agriculture and pharmacy in Telangana",
  url: "https://tgche.ac.in/",
  source: "Telangana Council of Higher Education",
  checkedOn: "2026-12-26",
};
const bitsat: Exam = {
  name: "BITSAT",
  for: "Degrees at the BITS campuses, one of them in Hyderabad",
  url: "https://admissions.bits-pilani.ac.in/BITSAT_LP/index.html",
  source: "BITS Pilani",
  checkedOn: "2026-12-26",
};
const clat: Exam = {
  name: "CLAT",
  for: "Five-year law degrees at the National Law Universities",
  url: "https://consortiumofnlus.ac.in/",
  source: "Consortium of National Law Universities",
  checkedOn: "2026-12-26",
};
const caFoundation: Exam = {
  name: "CA Foundation",
  for: "The first step to become a chartered accountant",
  url: "https://icai-call-sahayata.icai.org/wp-content/uploads/2024/10/CA-Courses-.pdf",
  source: "The Institute of Chartered Accountants of India",
  checkedOn: "2026-12-26",
};

export const paths: Record<Stream, Path> = {
  MPC: {
    subjects: ["Maths", "Physics", "Chemistry"],
    degrees: [...engineering, ...commerce, ...arts],
    exams: [jeeMain, apEapcet, tgEapcet, bitsat, cuet],
  },
  BiPC: {
    subjects: ["Biology", "Physics", "Chemistry"],
    degrees: [...life, ...commerce, ...arts],
    exams: [neet, apEapcet, tgEapcet, cuet],
  },
  MBiPC: {
    subjects: ["Maths", "Biology", "Physics", "Chemistry"],
    degrees: [...life, ...engineering, ...commerce, ...arts],
    exams: [neet, jeeMain, apEapcet, tgEapcet, bitsat, cuet],
  },
  MEC: {
    subjects: ["Maths", "Economics", "Commerce"],
    degrees: [...commerce, degree("B.A. or B.Sc. in Economics", 3, "Banking", "Data work", "M.A."), degree("BCA", 3, "Software developer", "MCA"), ...arts],
    exams: [caFoundation, cuet, clat],
  },
  CEC: {
    subjects: ["Civics", "Economics", "Commerce"],
    degrees: [...arts, ...commerce],
    exams: [clat, cuet, caFoundation],
  },
};

/** Ways after Class 10 that lead to work sooner. */
export const otherPaths: { name: string; about: string; next: string; exam: Exam }[] = [
  {
    name: "Polytechnic",
    about: "A diploma in engineering or technology, usually in 3 years.",
    next: "You can work as a technician, or join the second year of a B.Tech.",
    exam: {
      name: "POLYCET",
      for: "Diploma courses in Telangana after Class 10. Andhra Pradesh has a test of its own.",
      url: "https://sbtet.telangana.gov.in/downloads/Circular/Brief%20Notification%20POLYCET%202025.pdf",
      source: "State Board of Technical Education and Training, Telangana",
      checkedOn: "2026-12-26",
    },
  },
  {
    name: "ITI",
    about: "Training for one trade, such as turner or drone technician, in 6 months to 2 years.",
    next: "You can work in the trade, become an apprentice, or go on to a diploma.",
    exam: {
      name: "Craftsmen Training Scheme",
      for: "What the training is, with the trades of one national institute as an example",
      url: "https://nstiludhiana.dgt.gov.in/en/node/683",
      source: "Directorate General of Training",
      checkedOn: "2026-12-26",
    },
  },
];

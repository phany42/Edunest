import { streams } from "../career/suggest";
import { type College, type Opportunity, type Resource, type Subject, rows, server, today } from "./server";

export type Field = {
  name: string;
  label: string;
  help?: string;
  type?: "text" | "url" | "date" | "long" | "choice" | "yes-no" | "list";
  choices?: { value: string; label: string }[];
  required?: boolean;
  max?: number;
  /** Hides the field unless this says it applies. */
  when?: (values: Record<string, string>) => boolean;
};

export type Item = (Resource | Opportunity | College) & { id: string; title: string; published: boolean };

export type Editor = {
  table: "resources" | "opportunities" | "colleges";
  /** What one item is called, as in "Add a lesson". */
  one: string;
  load: () => Promise<{ items: Item[]; fields: Field[] }>;
  detail: (item: Item) => string;
  /** Says what an admin should look at again, or nothing. */
  warning: (item: Item) => string;
  numbers: string[];
};

const kinds = {
  video: "Video",
  pdf: "PDF",
  notes: "Notes written by EduNest",
  model_paper: "Model paper",
  website: "Website",
};
const opportunityKinds = { scholarship: "Scholarship", internship: "Internship", job: "Job" };
const choices = (from: Record<string, string>) => Object.entries(from).map(([value, label]) => ({ value, label }));

const link: Field = { name: "url", label: "Official link", help: "Starts with https://", type: "url" };
const source: Field[] = [
  { name: "source_name", label: "Source", help: "Who runs the official site, such as NCERT", required: true },
  { name: "checked_on", label: "Checked on", help: "The day you opened the link and it was right", type: "date", required: true },
];
const published: Field = { name: "published", label: "Show to students", type: "yes-no" };

export const resourceEditor: Editor = {
  table: "resources",
  one: "lesson",
  numbers: ["subject_id"],
  async load() {
    const [items, subjects] = await Promise.all([
      rows<Resource[]>(server().from("resources").select("*").order("created_at", { ascending: false })),
      rows<Subject[]>(server().from("subjects").select("id, name").order("position")),
    ]);
    const fields: Field[] = [
      { name: "title", label: "Title", required: true, max: 150 },
      { name: "kind", label: "Type", type: "choice", choices: choices(kinds), required: true },
      { ...link, required: true, when: (v) => v.kind !== "notes" },
      { name: "body", label: "Notes", type: "long", max: 50000, required: true, when: (v) => v.kind === "notes" },
      {
        name: "subject_id",
        label: "Subject",
        type: "choice",
        choices: [{ value: "", label: "All subjects" }, ...subjects.map((s) => ({ value: String(s.id), label: s.name }))],
      },
      { name: "description", label: "Description", type: "long", max: 500 },
      { name: "class_level", label: "Class", help: "Such as Class 10. Leave empty for all." },
      { name: "board", label: "Board", help: "Such as CBSE. Leave empty for all." },
      { name: "language", label: "Language", required: true },
      ...source,
      {
        name: "permission_note",
        label: "Why EduNest may use it",
        help: "Such as: link to the official free site",
        required: true,
      },
      { name: "review_by", label: "Check again by", type: "date" },
      published,
    ];
    return { items, fields };
  },
  detail: (item) => {
    const r = item as Resource;
    return [kinds[r.kind], r.class_level, r.board, r.language, r.source_name].filter(Boolean).join(", ");
  },
  warning: (item) => {
    const due = (item as Resource).review_by;
    return due && due < today() ? "Time to check this link again" : "";
  },
};

export const opportunityEditor: Editor = {
  table: "opportunities",
  one: "opportunity",
  numbers: [],
  async load() {
    const items = await rows<Opportunity[]>(server().from("opportunities").select("*").order("created_at", { ascending: false }));
    const fields: Field[] = [
      { name: "title", label: "Title", required: true, max: 150 },
      { name: "kind", label: "Type", type: "choice", choices: choices(opportunityKinds), required: true },
      { name: "organisation", label: "Organisation", required: true },
      { ...link, required: true },
      { name: "deadline", label: "Apply by", help: "Leave empty if the site has several dates", type: "date" },
      { name: "eligibility", label: "Who can apply", type: "long" },
      { name: "region", label: "Region", help: "All India, or a state such as Telangana", required: true },
      {
        name: "sector",
        label: "Sector",
        type: "choice",
        choices: [{ value: "", label: "Not a job" }, { value: "government", label: "Government" }, { value: "private", label: "Private" }],
      },
      { name: "stages", label: "For whom", help: "School, Diploma, Degree or Graduate, with commas between. Empty for everyone.", type: "list" },
      { name: "published_on", label: "Published on", help: "The day it came out. New government jobs show in the daily popup.", type: "date", required: true },
      { name: "location", label: "Location" },
      {
        name: "apply_email",
        label: "Employer's email for applications",
        help: "Only when the employer agreed in writing that EduNest may send students' applications here",
        when: (v) => v.kind === "internship",
      },
      { name: "employer_agreed_on", label: "Employer agreed on", type: "date", required: true, when: (v) => v.kind === "internship" && v.apply_email !== "" },
      { name: "fee", label: "Fee", help: "Only list opportunities that are free, or say the exact official fee" },
      ...source,
      published,
    ];
    return { items, fields };
  },
  detail: (item) => {
    const o = item as Opportunity;
    return [opportunityKinds[o.kind], o.organisation].join(", ");
  },
  warning: (item) => {
    const deadline = (item as Opportunity).deadline;
    return deadline && deadline < today() ? "The last date has passed, so students no longer see it" : "";
  },
};

export const collegeEditor: Editor = {
  table: "colleges",
  one: "college",
  numbers: [],
  async load() {
    const items = await rows<College[]>(server().from("colleges").select("*").order("title"));
    const fields: Field[] = [
      { name: "title", label: "Name", required: true, max: 150 },
      { name: "city", label: "City", required: true },
      { name: "state", label: "State", required: true },
      { name: "courses", label: "Courses", help: "As the college names them, with commas between", type: "list", required: true },
      { name: "streams", label: "Streams that can join", help: `From ${streams.join(", ")}, with commas between`, type: "list", required: true },
      { ...link, required: true },
      ...source,
      published,
    ];
    return { items, fields };
  },
  detail: (item) => {
    const c = item as College;
    return [c.city, c.state, c.courses.join(", ")].join(", ");
  },
  warning: () => "",
};

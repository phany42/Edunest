import type { Course } from "../platform/types";

/** What the front page shows before anyone signs in. The full list comes from the platform afterwards. */
export const courses: Pick<Course, "id" | "title" | "subject" | "level">[] = [
  { id: "maths-10-quadratics", title: "Quadratic equations", subject: "Maths", level: "Class 10" },
  { id: "physics-10-electricity", title: "Electricity", subject: "Physics", level: "Class 10" },
  { id: "biology-10-life-processes", title: "Life processes", subject: "Biology", level: "Class 10" },
  { id: "chemistry-10-reactions", title: "Chemical reactions and equations", subject: "Chemistry", level: "Class 10" },
  { id: "computers-python", title: "First steps in Python", subject: "Computers", level: "College" },
  { id: "coding-c-first-steps", title: "First steps in C", subject: "Computers", level: "College" },
  { id: "coding-java-first-steps", title: "First steps in Java", subject: "Computers", level: "College" },
  { id: "history-ancient-india", title: "Ancient India", subject: "History", level: "All classes" },
  { id: "english-tenses", title: "English tenses made clear", subject: "English", level: "All classes" },
  { id: "spoken-english-daily", title: "Spoken English for every day", subject: "English", level: "All classes" },
  { id: "aptitude-percentages", title: "Percentages for exams", subject: "Aptitude", level: "Job exams" },
];

import type { Domain } from "../platform/types";

export type Question = { prompt: string; options: string[]; answer: number; why: string };

/** Something to hear and say. `sound` shows how to read it for someone who does not know the letters. */
export type Phrase = { say: string; means: string; sound?: string; lang: "en-IN" | "te-IN" };

export type LessonContent = {
  id: string;
  chapter: string;
  title: string;
  minutes: number;
  /** The 11-character id of a YouTube video, played inside the lesson. */
  video?: string;
  notes: string;
  /** Practised aloud in the lesson, one at a time. */
  phrases?: Phrase[];
  /** Single words from the notes, each with a clue, for word puzzles. */
  terms: { term: string; meaning: string }[];
  questions: Question[];
};

export type CourseContent = {
  id: string;
  /** False keeps a course from students until someone has read it. */
  published?: boolean;
  domain: Domain;
  title: string;
  subject: string;
  level: string;
  about: string;
  lessons: LessonContent[];
};

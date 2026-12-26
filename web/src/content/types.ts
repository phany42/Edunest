export type Question = { prompt: string; options: string[]; answer: number; why: string };

export type LessonContent = {
  id: string;
  chapter: string;
  title: string;
  minutes: number;
  /** The 11-character id of a YouTube video, played inside the lesson. */
  video?: string;
  notes: string;
  questions: Question[];
};

export type CourseContent = {
  id: string;
  title: string;
  subject: string;
  level: string;
  about: string;
  lessons: LessonContent[];
};

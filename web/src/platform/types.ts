import type { Phrase } from "../content/types";
import type { ExamSubject, Marks, Stream } from "../career/suggest";

export type Role = "student" | "parent" | "admin";

export type Me = {
  id: string;
  role: Role;
  name: string;
  userCode?: string;
  level?: string;
  onLeaderboard?: boolean;
};

export type Registration = {
  fullName: string;
  email: string;
  parentName: string;
  parentPhone: string;
  password: string;
  level: string;
  parentAgreed: boolean;
};

export type LessonInfo = { id: string; chapter: string; title: string; minutes: number; hasVideo: boolean };
export type Domain = "study" | "coding" | "languages";
export type Course = { id: string; domain: Domain; title: string; subject: string; level: string; about: string; lessons: LessonInfo[] };
export type Question = { id: string; prompt: string; options: string[] };
export type Lesson = { id: string; video: string | null; notes: string; phrases: Phrase[]; questions: Question[]; myNote: string };
export type QuizResult = {
  score: number;
  total: number;
  results: { id: string; answer: number; why: string; correct: boolean }[];
};

/** What this student has done: finished lessons, and the best quiz score for each lesson. */
export type Done = { lessons: Set<string>; best: Map<string, { score: number; total: number }>; last: string | null };

export type Session = {
  id: string;
  studentId: string;
  subject: string;
  /** ISO time. */
  startedAt: string;
  studiedMs: number;
  timesLeft: number;
};

/** A study time that a student chose and that has ended. */
export type StudyTime = {
  id: string;
  /** ISO time. */
  startedAt: string;
  /** With any time that was added later. */
  plannedMinutes: number;
  endedEarly: boolean;
};

/** What a student did on one Indian day. */
export type DayReport = {
  studiedMs: number;
  /** Titles of the lessons finished. */
  lessons: string[];
  right: number;
  answered: number;
  /** Study times stopped before their end. */
  endedEarly: number;
  timesLeft: number;
};

export type Report = {
  today: DayReport;
  studiedMs: number;
  sessions: number;
  timesLeft: number;
  lessonsCompleted: number;
  lessonsThisWeek: number;
  /** Null until the first quiz. */
  quizPercent: number | null;
  days: { day: string; studiedMs: number }[];
  subjects: { subject: string; studiedMs: number }[];
  courses: { title: string; done: number; total: number }[];
  quizzes: { lesson: string; subject: string; score: number; total: number }[];
  /** Days in a row with at least 10 minutes. */
  streak: number;
  /** Subjects with many wrong answers this month, weakest first. */
  strengthen: { subject: string; percent: number }[];
};

export type Child = { id: string; name: string; approved: boolean; report: Report | null };

export type PlayKind = "quiz" | "words" | "mistakes";
/** A question has options. A word puzzle has the letters of the word in another order. */
export type PlayItem = { id: string; prompt: string; options?: string[]; letters?: string };
export type Round = { id: string; kind: PlayKind; items: PlayItem[] };
export type RoundResult = {
  points: number;
  right: number;
  total: number;
  results: { id: string; correct: boolean; answer: string; why: string }[];
};
/** The name is a nickname, and empty for a student who has not joined and sees only their own place. */
export type RankRow = { place: number; name: string; points: number; isMe: boolean };
export type MyRank = { place: number; of: number; points: number };

export type LibraryLink = {
  id: string;
  kind: "video" | "pdf" | "notes" | "model_paper" | "website";
  /** Null for every class. */
  level: string | null;
  /** Null for every subject. */
  subject: string | null;
  title: string;
  description: string;
  url: string;
  source: string;
  checkedOn: string;
};
export type Opportunity = {
  /** The day the employer agreed that EduNest may apply by email. */
  agreedOn?: string | null;
  id: string;
  kind: "job" | "internship" | "scholarship";
  title: string;
  organisation: string;
  eligibility: string;
  fee: string;
  deadline: string | null;
  url: string;
  checkedOn: string;
  /** All India, or the state it is for. */
  region: string;
  sector: "government" | "private" | null;
  /** Who it is for, such as School or Degree. Empty for everyone. */
  stages: string[];
  publishedOn: string;
};
/** What a student writes about themselves, for application letters. */
export type Cv = { headline: string; education: string; skills: string; projects: string; about: string };
export type ApplicationStatus = "applied" | "interview" | "selected" | "closed";
/** `on` is the day it was sent. */
export type Application = { opportunityId: string; status: ApplicationStatus; on: string; sentByEduNest?: boolean };
export type College = {
  id: string;
  name: string;
  city: string;
  state: string;
  courses: string[];
  /** Streams whose students can join. */
  streams: Stream[];
  url: string;
  source: string;
  checkedOn: string;
};

/** The latest career exam of a student. `takenOn` is an ISO time. */
export type CareerResult = { marks: Marks; likes: Stream[]; takenOn: string };

/** A problem whose message can be shown to the person as it is. */
export class Problem extends Error {}

/** Everything the portals need. The server version uses Supabase; the practice version uses this browser only. */
export interface Platform {
  readonly practice: boolean;
  me(): Promise<Me | null>;
  /** Creates the account, signs in and returns the new user ID. */
  register(form: Registration): Promise<string>;
  signInStudent(login: string, password: string): Promise<void>;
  sendParentCode(phone: string): Promise<void>;
  signInParent(phone: string, code: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  setLevel(level: string): Promise<void>;

  courses(): Promise<Course[]>;
  lesson(id: string): Promise<Lesson>;
  done(): Promise<Done>;
  completeLesson(id: string): Promise<void>;
  submitQuiz(lessonId: string, answers: Record<string, number>): Promise<QuizResult>;
  saveNote(lessonId: string, body: string): Promise<void>;
  addSession(session: Session): Promise<void>;
  addStudyTime(time: StudyTime): Promise<void>;

  report(): Promise<Report>;
  /** Null when nothing can be asked: no finished lesson yet, or no mistake left. */
  startRound(kind: PlayKind, subject: string | null): Promise<Round | null>;
  /** The answers are the number of the option, or the spelled word. */
  finishRound(id: string, answers: Record<string, string | number>): Promise<RoundResult>;
  /** Points of the last 7 days among students of the same class. */
  ranks(subject: string | null): Promise<RankRow[]>;
  /** Null without points or without a class. */
  myRank(): Promise<MyRank | null>;
  /** An empty name leaves the ranks. */
  setLeaderboardName(name: string): Promise<void>;

  careerQuestions(): Promise<(Question & { subject: ExamSubject })[]>;
  /** Marks the exam and keeps it in place of an earlier one. */
  finishCareerExam(answers: Record<string, number>, likes: Stream[]): Promise<Marks>;
  /** Null before the first exam. */
  careerResult(): Promise<CareerResult | null>;

  children(): Promise<Child[]>;
  approveChild(id: string): Promise<void>;
  /** Where the daily report goes, or null when the parent does not want it by email. */
  reportEmail(): Promise<string | null>;
  setReportEmail(email: string | null): Promise<void>;

  library(): Promise<LibraryLink[]>;
  colleges(): Promise<College[]>;
  opportunities(): Promise<Opportunity[]>;
  savedOpportunities(): Promise<Set<string>>;
  setSaved(id: string, saved: boolean): Promise<void>;
  /** Null until the student has written one. */
  cv(): Promise<Cv | null>;
  saveCv(cv: Cv): Promise<void>;
  /** Newest first. */
  applications(): Promise<Application[]>;
  /** Null removes it. */
  setApplication(opportunityId: string, status: ApplicationStatus | null): Promise<void>;
  /** Whether EduNest applies for internships by email, and the address employers answer to. */
  autoApply(): Promise<{ on: boolean; email: string }>;
  /** Switching it on also says that the student is 18 or older. */
  setAutoApply(on: boolean): Promise<void>;
  reportLink(kind: "library" | "opportunity", id: string, reason: string): Promise<void>;
}

/** 98765 43210, 098765 43210 and +91 98765 43210 as 919876543210, or null when it is not an Indian mobile number. */
export function mobileNumber(typed: string): string | null {
  const digits = typed.replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : null;
}

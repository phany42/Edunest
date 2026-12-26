import { colleges } from "../content/colleges";
import { courses as content } from "../content/courses";
import { library, opportunities } from "../content/links";
import { careerQuestions, markCareerExam } from "./practice/career";
import { dayReport } from "./practice/day";
import { type Answer, finishRound, indianDay, myRank, ranks, remember, startRound, streak, strengthen } from "./practice/play";
import { type Application, type CareerResult, type Cv, type Platform, Problem, type Report, type Session, type StudyTime } from "./types";

/** The code that every parent uses in the practice version, because it cannot send an SMS. */
export const PRACTICE_CODE = "123456";

type Student = {
  id: string;
  name: string;
  email: string;
  userCode: string;
  level: string;
  parentName: string;
  parentPhone: string;
  salt: string;
  passwordHash: string;
  approved: boolean;
  leaderboardName: string | null;
  completed: Record<string, string>;
  attempts: { lesson: string; score: number; total: number; at: string }[];
  notes: Record<string, string>;
  saved: string[];
  sessions: Session[];
  studyTimes: StudyTime[];
  answers: Answer[];
  round: { id: string; items: string[] } | null;
  career: CareerResult | null;
  cv: Cv | null;
  applications: Application[];
  autoApply: boolean;
};
type Store = {
  students: Student[];
  /** By the parent's number. */
  reportEmails: Record<string, string>;
  signedIn: { role: "student" | "parent"; id: string } | null;
};

const KEY = "edunest.practice.v1";
const lessons = content.flatMap((course) => course.lessons.map((lesson) => ({ ...lesson, course })));

function read(): Store {
  const saved = localStorage.getItem(KEY);
  if (!saved) return { students: [], reportEmails: {}, signedIn: null };
  const store: Store = JSON.parse(saved);
  store.reportEmails ??= {};
  // Whoever used an earlier version of EduNest has none yet.
  for (const student of store.students) {
    student.studyTimes ??= [];
    student.answers ??= [];
    student.round ??= null;
    student.career ??= null;
    student.cv ??= null;
    student.applications ??= [];
    student.autoApply ??= false;
  }
  return store;
}
const write = (store: Store) => localStorage.setItem(KEY, JSON.stringify(store));

async function hash(password: string, salt: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + password));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

const DAY = 86_400_000;

function bestAttempts(student: Student) {
  const best = new Map<string, Student["attempts"][number]>();
  for (const attempt of student.attempts) {
    const old = best.get(attempt.lesson);
    if (!old || attempt.score > old.score) best.set(attempt.lesson, attempt);
  }
  return best;
}

/** The same report that the database makes in private.progress_report. */
function reportFor(student: Student): Report {
  const days = Array.from({ length: 7 }, (_, i) => indianDay(Date.now() - (6 - i) * DAY));
  const week = student.sessions.filter((s) => days.includes(indianDay(Date.parse(s.startedAt))));
  const sum = (list: Session[]) => list.reduce((total, s) => total + s.studiedMs, 0);
  const best = [...bestAttempts(student).values()].sort((a, b) => b.at.localeCompare(a.at));
  const total = best.reduce((n, a) => n + a.total, 0);
  const finished = Object.keys(student.completed);
  return {
    today: dayReport(student, days[6]),
    studiedMs: sum(week),
    sessions: week.length,
    timesLeft: week.reduce((n, s) => n + s.timesLeft, 0),
    lessonsCompleted: finished.length,
    lessonsThisWeek: Object.values(student.completed).filter((at) => days.includes(indianDay(Date.parse(at)))).length,
    quizPercent: total ? Math.round((100 * best.reduce((n, a) => n + a.score, 0)) / total) : null,
    days: days.map((day) => ({ day, studiedMs: sum(week.filter((s) => indianDay(Date.parse(s.startedAt)) === day)) })),
    subjects: [...new Set(week.map((s) => s.subject))]
      .map((subject) => ({ subject, studiedMs: sum(week.filter((s) => s.subject === subject)) }))
      .sort((a, b) => b.studiedMs - a.studiedMs),
    courses: content
      .map((c) => ({ title: c.title, done: c.lessons.filter((l) => l.id in student.completed).length, total: c.lessons.length }))
      .filter((c) => c.done > 0),
    quizzes: best.slice(0, 20).map((a) => {
      const lesson = lessons.find((l) => l.id === a.lesson)!;
      return { lesson: lesson.title, subject: lesson.course.subject, score: a.score, total: a.total };
    }),
    streak: streak(student.sessions),
    strengthen: strengthen(student),
  };
}

/** A made-up student with a week of study, so a visitor can look around without registering. */
function sampleStudent(): Student {
  const at = (daysAgo: number, hour: number) => new Date(Date.now() - daysAgo * DAY - hour * 3_600_000).toISOString();
  const week: [number, number, string, number][] = [
    [6, 34, "Maths", 1],
    [5, 52, "Maths", 0],
    [4, 28, "Physics", 2],
    [3, 61, "Physics", 0],
    [1, 45, "Biology", 1],
    [1, 22, "English", 0],
  ];
  const sample: Student = {
    id: "sample",
    name: "Asha Rao",
    email: "asha@example.com",
    userCode: "EN48271934",
    level: "Class 10",
    parentName: "Lakshmi Rao",
    parentPhone: "919876543210",
    salt: "",
    passwordHash: "",
    approved: true,
    leaderboardName: null,
    completed: {
      "quadratics-what": at(6, 1),
      "quadratics-factorise": at(5, 1),
      "newton-first": at(4, 1),
      "newton-second": at(3, 1),
      "life-photosynthesis": at(1, 1),
      "tenses-simple": at(1, 2),
    },
    attempts: [
      { lesson: "quadratics-what", score: 3, total: 3, at: at(6, 1) },
      { lesson: "quadratics-factorise", score: 2, total: 3, at: at(5, 1) },
      { lesson: "newton-first", score: 2, total: 3, at: at(4, 1) },
      { lesson: "newton-second", score: 1, total: 3, at: at(3, 1) },
      { lesson: "life-photosynthesis", score: 3, total: 3, at: at(1, 1) },
    ],
    notes: {},
    saved: [],
    sessions: week.map(([daysAgo, minutes, subject, timesLeft], i) => ({
      id: `sample-${i}`,
      studentId: "sample",
      subject,
      startedAt: at(daysAgo, 1 + i / 10),
      studiedMs: minutes * 60_000,
      timesLeft,
    })),
    studyTimes: [],
    answers: [],
    round: null,
    career: null,
    cv: null,
    applications: [],
    autoApply: false,
  };
  for (const { lesson, score, total, at } of sample.attempts) {
    for (let i = 0; i < total; i++) remember(sample, `${lesson}:${i}`, i < score, at);
  }
  return sample;
}

export type PracticePlatform = Platform & { enterSample(role: "student" | "parent"): Promise<void> };

export function practicePlatform(): PracticePlatform {
  function student(store: Store): Student {
    const found = store.signedIn?.role === "student" && store.students.find((s) => s.id === store.signedIn!.id);
    if (!found) throw new Problem("Your sign-in has ended. Sign in again.");
    return found;
  }
  function change<T>(edit: (student: Student) => T): T {
    const store = read();
    const result = edit(student(store));
    write(store);
    return result;
  }

  return {
    practice: true,

    async enterSample(role) {
      const store = read();
      if (!store.students.some((s) => s.id === "sample")) store.students.push(sampleStudent());
      store.signedIn = role === "student" ? { role, id: "sample" } : { role, id: "919876543210" };
      write(store);
    },

    async me() {
      const store = read();
      if (!store.signedIn) return null;
      if (store.signedIn.role === "parent") {
        const child = store.students.find((s) => s.parentPhone === store.signedIn!.id && s.approved);
        return { id: store.signedIn.id, role: "parent", name: child?.parentName ?? "" };
      }
      const me = store.students.find((s) => s.id === store.signedIn!.id);
      if (!me) return null;
      return { id: me.id, role: "student", name: me.name, userCode: me.userCode, level: me.level, onLeaderboard: me.leaderboardName !== null };
    },

    async register(form) {
      const store = read();
      const email = form.email.trim().toLowerCase();
      if (store.students.some((s) => s.email === email)) throw new Problem("This email already has an account. Sign in instead.");
      const salt = crypto.randomUUID();
      const made: Student = {
        id: crypto.randomUUID(),
        name: form.fullName.trim(),
        email,
        userCode: `EN${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
        level: form.level,
        parentName: form.parentName.trim(),
        parentPhone: form.parentPhone,
        salt,
        passwordHash: await hash(form.password, salt),
        approved: false,
        leaderboardName: null,
        completed: {},
        attempts: [],
        notes: {},
        saved: [],
        sessions: [],
        studyTimes: [],
        answers: [],
        round: null,
        career: null,
        cv: null,
        applications: [],
        autoApply: false,
      };
      store.students.push(made);
      store.signedIn = { role: "student", id: made.id };
      write(store);
      return made.userCode;
    },
    async signInStudent(login, password) {
      const store = read();
      const code = login.toUpperCase().replace(/[^A-Z0-9]/g, "");
      const found = store.students.find((s) => s.userCode === code || s.email === login.trim().toLowerCase());
      if (!found || (await hash(password, found.salt)) !== found.passwordHash) {
        throw new Problem("The user ID or password is not right");
      }
      store.signedIn = { role: "student", id: found.id };
      write(store);
    },
    async sendParentCode() {},
    async signInParent(phone, code) {
      if (code !== PRACTICE_CODE) throw new Problem("That code is not right. In the practice version it is 123456.");
      const store = read();
      store.signedIn = { role: "parent", id: phone };
      write(store);
    },
    async signOut() {
      write({ ...read(), signedIn: null });
    },
    async deleteAccount() {
      const store = read();
      const { signedIn } = store;
      if (signedIn?.role === "student") store.students = store.students.filter((s) => s.id !== signedIn.id);
      else if (signedIn) {
        for (const s of store.students) if (s.parentPhone === signedIn.id) s.approved = false;
        delete store.reportEmails[signedIn.id];
      }
      store.signedIn = null;
      write(store);
    },
    async setLevel(level) {
      change((s) => (s.level = level));
    },

    async courses() {
      return content.map(({ lessons: list, ...course }) => ({
        ...course,
        lessons: list.map(({ id, chapter, title, minutes, video }) => ({ id, chapter, title, minutes, hasVideo: video !== undefined })),
      }));
    },
    async lesson(id) {
      const lesson = lessons.find((l) => l.id === id);
      if (!lesson) throw new Problem("This lesson does not exist any more.");
      return {
        id,
        video: lesson.video ?? null,
        notes: lesson.notes,
        phrases: lesson.phrases ?? [],
        questions: lesson.questions.map((q, i) => ({ id: String(i), prompt: q.prompt, options: q.options })),
        myNote: student(read()).notes[id] ?? "",
      };
    },
    async done() {
      const me = student(read());
      const byTime = Object.entries(me.completed).sort((a, b) => b[1].localeCompare(a[1]));
      return { lessons: new Set(byTime.map(([id]) => id)), best: bestAttempts(me), last: byTime[0]?.[0] ?? null };
    },
    async completeLesson(id) {
      change((s) => (s.completed[id] ??= new Date().toISOString()));
    },
    async submitQuiz(lessonId, answers) {
      const results = lessons
        .find((l) => l.id === lessonId)!
        .questions.map((q, i) => ({ id: String(i), answer: q.answer, why: q.why, correct: answers[i] === q.answer }));
      const score = results.filter((r) => r.correct).length;
      change((s) => {
        s.attempts.push({ lesson: lessonId, score, total: results.length, at: new Date().toISOString() });
        for (const r of results) remember(s, `${lessonId}:${r.id}`, r.correct);
      });
      return { score, total: results.length, results };
    },
    async saveNote(lessonId, body) {
      change((s) => (s.notes[lessonId] = body));
    },
    async addSession(session) {
      const store = read();
      const owner = store.students.find((s) => s.id === session.studentId);
      if (!owner || owner.sessions.some((s) => s.id === session.id)) return;
      owner.sessions.push(session);
      write(store);
    },
    async addStudyTime(time) {
      change((s) => {
        if (!s.studyTimes.some((t) => t.id === time.id)) s.studyTimes.push(time);
      });
    },

    async report() {
      return reportFor(student(read()));
    },
    startRound: async (kind, subject) => change((s) => startRound(s, kind, subject)),
    finishRound: async (id, answers) => change((s) => finishRound(s, id, answers)),
    async ranks(subject) {
      const store = read();
      return ranks(store.students, student(store), subject);
    },
    async myRank() {
      const store = read();
      return myRank(store.students, student(store));
    },
    async setLeaderboardName(name) {
      if (name.trim() && !student(read()).approved) throw new Problem("A parent has to approve your account first");
      change((s) => (s.leaderboardName = name.trim() || null));
    },

    careerQuestions: async () => careerQuestions(),
    finishCareerExam: async (answers, likes) => change((s) => (s.career = markCareerExam(answers, likes)).marks),
    careerResult: async () => student(read()).career,

    async children() {
      const store = read();
      return store.students
        .filter((s) => store.signedIn?.role === "parent" && s.parentPhone === store.signedIn.id)
        .map((s) => ({
          id: s.id,
          name: s.approved ? s.name : s.name.split(" ")[0],
          approved: s.approved,
          report: s.approved ? reportFor(s) : null,
        }));
    },
    async approveChild(id) {
      const store = read();
      const child = store.students.find((s) => s.id === id && s.parentPhone === store.signedIn?.id);
      if (child) child.approved = true;
      write(store);
    },

    async reportEmail() {
      const { reportEmails, signedIn } = read();
      return reportEmails[signedIn!.id] ?? null;
    },
    async setReportEmail(email) {
      const store = read();
      if (email) store.reportEmails[store.signedIn!.id] = email;
      else delete store.reportEmails[store.signedIn!.id];
      write(store);
    },

    library: async () => library,
    colleges: async () => colleges,
    opportunities: async () => opportunities,
    async savedOpportunities() {
      return new Set(student(read()).saved);
    },
    async setSaved(id, saved) {
      change((s) => (s.saved = saved ? [...new Set([...s.saved, id])] : s.saved.filter((x) => x !== id)));
    },
    cv: async () => student(read()).cv,
    async saveCv(cv) {
      change((s) => (s.cv = cv));
    },
    applications: async () => student(read()).applications.toSorted((a, b) => b.on.localeCompare(a.on)),
    async setApplication(opportunityId, status) {
      change((s) => {
        const on = s.applications.find((a) => a.opportunityId === opportunityId)?.on ?? indianDay(Date.now());
        s.applications = s.applications.filter((a) => a.opportunityId !== opportunityId);
        if (status) s.applications.push({ opportunityId, status, on });
      });
    },
    async autoApply() {
      const { autoApply: on, email } = student(read());
      return { on, email };
    },
    async setAutoApply(on) {
      change((s) => (s.autoApply = on));
    },
    async reportLink() {},
  };
}

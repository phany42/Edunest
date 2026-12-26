import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExamSubject, Marks } from "../career/suggest";
import {
  type Application,
  type CareerResult,
  type Child,
  type College,
  type Cv,
  type Domain,
  type Lesson,
  type LibraryLink,
  type Opportunity,
  type Platform,
  Problem,
  type Question,
  type QuizResult,
  type RankRow,
  type Report,
  type Round,
  type RoundResult,
} from "./types";

const OFFLINE = "No internet connection. Check it, then try again.";
const FAILED = "EduNest could not do that. Try again in a few minutes.";

type Failure = { message: string; code?: string; status?: number };

/** Turns a server error into words for the person. P0001 marks messages the database wrote for people. */
function explain(error: Failure): Problem {
  if (error.message.includes("fetch")) return new Problem(OFFLINE);
  if (error.code === "P0001") return new Problem(error.message);
  if (error.code === "otp_expired") return new Problem("That code is not right or has run out. Check the SMS or ask for a new code.");
  if (error.status === 429) return new Problem("Wait a minute before trying again.");
  return new Problem(FAILED);
}

async function ask<T>(query: PromiseLike<{ data: unknown; error: Failure | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw explain(error);
  return data as T;
}

type ReportRow = {
  today: { studied_ms: number; lessons: string[]; right: number; answered: number; ended_early: number; times_left: number };
  studied_ms: number;
  sessions: number;
  times_left: number;
  lessons_completed: number;
  lessons_this_week: number;
  quiz_percent: number | null;
  days: { day: string; studied_ms: number }[];
  subjects: { subject: string; studied_ms: number }[];
  courses: Report["courses"];
  quizzes: Report["quizzes"];
  streak: number;
  strengthen: Report["strengthen"];
};

const toReport = (r: ReportRow): Report => ({
  today: {
    studiedMs: r.today.studied_ms,
    lessons: r.today.lessons,
    right: r.today.right,
    answered: r.today.answered,
    endedEarly: r.today.ended_early,
    timesLeft: r.today.times_left,
  },
  studiedMs: r.studied_ms,
  sessions: r.sessions,
  timesLeft: r.times_left,
  lessonsCompleted: r.lessons_completed,
  lessonsThisWeek: r.lessons_this_week,
  quizPercent: r.quiz_percent,
  days: r.days.map((d) => ({ day: d.day, studiedMs: d.studied_ms })),
  subjects: r.subjects.map((s) => ({ subject: s.subject, studiedMs: s.studied_ms })),
  courses: r.courses,
  quizzes: r.quizzes,
  streak: r.streak,
  strengthen: r.strengthen,
});

export function remotePlatform(client: SupabaseClient, url: string, key: string): Platform {
  /** Calls one of EduNest's own server functions, whose error messages are written for people. */
  async function callFunction<T>(name: string, body: object): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${url}/functions/v1/${name}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: key },
        body: JSON.stringify(body),
      });
    } catch {
      throw new Problem(OFFLINE);
    }
    const answer = await response.json().catch(() => null);
    if (!response.ok) throw new Problem(answer?.message ?? FAILED);
    return answer;
  }

  type Tokens = { access_token: string; refresh_token: string };
  const useSession = (tokens: Tokens) => ask(client.auth.setSession(tokens));

  async function user() {
    const { data } = await client.auth.getSession();
    if (!data.session) throw new Problem("Your sign-in has ended. Sign in again.");
    return data.session.user;
  }

  return {
    practice: false,

    async me() {
      const { data } = await client.auth.getSession();
      const account = data.session?.user;
      if (!account) return null;
      const profile = await ask<{ role: "student" | "parent" | "admin"; full_name: string } | null>(
        client.from("profiles").select("role, full_name").eq("id", account.id).maybeSingle(),
      );
      // A parent has no profile until the first child is approved.
      if (!profile) return { id: account.id, role: "parent", name: "" };
      const me = { id: account.id, role: profile.role, name: profile.full_name };
      if (profile.role !== "student") return me;
      const student = await ask<{ user_code: string; class_level: string | null; on_leaderboard: boolean }>(
        client.from("students").select("user_code, class_level, on_leaderboard").eq("id", account.id).single(),
      );
      return { ...me, userCode: student.user_code, level: student.class_level ?? undefined, onLeaderboard: student.on_leaderboard };
    },

    async register(form) {
      const made = await callFunction<{ user_code: string; session: Tokens }>("register", {
        full_name: form.fullName,
        email: form.email,
        parent_name: form.parentName,
        parent_phone: form.parentPhone,
        password: form.password,
        class_level: form.level,
        parent_agreed: form.parentAgreed,
      });
      await useSession(made.session);
      return made.user_code;
    },
    async signInStudent(login, password) {
      await useSession(await callFunction<Tokens>("sign-in", { login, password }));
    },
    async sendParentCode(phone) {
      await ask(client.auth.signInWithOtp({ phone }));
    },
    async signInParent(phone, code) {
      await ask(client.auth.verifyOtp({ phone, token: code, type: "sms" }));
    },
    async signOut() {
      await client.auth.signOut({ scope: "local" });
    },
    async deleteAccount() {
      await ask(client.rpc("delete_my_account"));
      await client.auth.signOut({ scope: "local" });
    },
    async setLevel(level) {
      await ask(client.from("students").update({ class_level: level }).eq("id", (await user()).id));
    },

    async courses() {
      type Row = {
        id: string;
        domain: Domain;
        title: string;
        subject: string;
        level: string;
        about: string;
        lessons: { id: string; chapter: string; title: string; minutes: number; video: string | null }[];
      };
      const found = await ask<Row[]>(
        client
          .from("courses")
          .select("id, domain, title, subject, level, about, lessons(id, chapter, title, minutes, video)")
          .eq("published", true)
          .eq("lessons.published", true)
          .order("position")
          .order("position", { referencedTable: "lessons" }),
      );
      return found.map((course) => ({
        ...course,
        lessons: course.lessons.map(({ video, ...lesson }) => ({ ...lesson, hasVideo: video !== null })),
      }));
    },
    async lesson(id) {
      const [lesson, questions, note] = await Promise.all([
        ask<Pick<Lesson, "video" | "notes" | "phrases">>(client.from("lessons").select("video, notes, phrases").eq("id", id).single()),
        ask<Question[]>(client.rpc("lesson_questions", { lesson: id })),
        ask<{ body: string } | null>(client.from("lesson_notes").select("body").eq("lesson_id", id).maybeSingle()),
      ]);
      return { id, ...lesson, questions, myNote: note?.body ?? "" };
    },
    async done() {
      const [lessons, attempts] = await Promise.all([
        ask<{ lesson_id: string }[]>(
          client.from("completed_lessons").select("lesson_id").order("completed_at", { ascending: false }),
        ),
        ask<{ lesson_id: string; score: number; total: number }[]>(
          client.from("quiz_attempts").select("lesson_id, score, total").order("score", { ascending: false }),
        ),
      ]);
      const best = new Map<string, { score: number; total: number }>();
      for (const a of attempts) if (!best.has(a.lesson_id)) best.set(a.lesson_id, { score: a.score, total: a.total });
      return { lessons: new Set(lessons.map((l) => l.lesson_id)), best, last: lessons[0]?.lesson_id ?? null };
    },
    async completeLesson(id) {
      await ask(
        client
          .from("completed_lessons")
          .upsert({ student_id: (await user()).id, lesson_id: id }, { onConflict: "student_id,lesson_id", ignoreDuplicates: true }),
      );
    },
    submitQuiz: (lessonId, answers) => ask<QuizResult>(client.rpc("submit_quiz", { lesson: lessonId, answers })),
    async saveNote(lessonId, body) {
      await ask(
        client
          .from("lesson_notes")
          .upsert({ student_id: (await user()).id, lesson_id: lessonId, body, updated_at: new Date().toISOString() }),
      );
    },
    async addSession(session) {
      const { error } = await client.from("study_sessions").insert({
        id: session.id,
        student_id: session.studentId,
        subject: session.subject,
        started_at: session.startedAt,
        planned_ms: session.studiedMs,
        studied_ms: session.studiedMs,
        outcome: "COMPLETED",
        times_left: session.timesLeft,
      });
      // Sent before, or refused for good because it overlaps another session. Trying again would not help.
      if (error && !["23505", "23P01", "23514", "42501"].includes(error.code)) throw explain(error);
    },
    async addStudyTime(time) {
      const { error } = await client.from("study_times").insert({
        id: time.id,
        student_id: (await user()).id,
        started_at: time.startedAt,
        planned_minutes: time.plannedMinutes,
        ended_early: time.endedEarly,
      });
      if (error && !["23505", "23514", "42501"].includes(error.code)) throw explain(error);
    },

    async report() {
      return toReport(await ask<ReportRow>(client.rpc("my_progress")));
    },
    startRound: (kind, subject) => ask<Round | null>(client.rpc("start_round", { kind, for_subject: subject })),
    finishRound: (id, answers) => ask<RoundResult>(client.rpc("finish_round", { round: id, answers })),
    async ranks(subject) {
      const found = await ask<{ place: number; name: string; points: number; is_me: boolean }[]>(client.rpc("ranks", { for_subject: subject }));
      return found.map(({ is_me, ...row }): RankRow => ({ ...row, isMe: is_me }));
    },
    async myRank() {
      const [mine] = await ask<{ place: number; of_students: number; points: number }[]>(client.rpc("my_rank"));
      return mine ? { place: mine.place, of: mine.of_students, points: mine.points } : null;
    },
    async setLeaderboardName(name) {
      await ask(client.rpc("set_leaderboard_name", { new_name: name }));
    },

    careerQuestions: () => ask<(Question & { subject: ExamSubject })[]>(client.rpc("career_questions")),
    finishCareerExam: (answers, likes) => ask<Marks>(client.rpc("finish_career_exam", { answers, likes })),
    careerResult: () => ask<CareerResult | null>(client.from("career_results").select("marks, likes, takenOn:taken_on").maybeSingle()),

    async children() {
      const found = await ask<{ student_id: string; name: string; approved: boolean; report: ReportRow | null }[]>(
        client.rpc("my_children"),
      );
      return found.map(
        (c): Child => ({ id: c.student_id, name: c.name, approved: c.approved, report: c.report && toReport(c.report) }),
      );
    },
    async approveChild(id) {
      await ask(client.rpc("approve_child", { child: id }));
    },

    async reportEmail() {
      const found = await ask<{ email: string } | null>(client.from("parent_contacts").select("email").maybeSingle());
      return found?.email ?? null;
    },
    async setReportEmail(email) {
      const parent_id = (await user()).id;
      const table = client.from("parent_contacts");
      await ask(email ? table.upsert({ parent_id, email }) : table.delete().eq("parent_id", parent_id));
    },

    async library() {
      type Row = Omit<LibraryLink, "subject"> & { subject: { name: string } | null };
      const found = await ask<Row[]>(
        client
          .from("resources")
          .select("id, kind, level:class_level, subject:subjects(name), title, description, url, source:source_name, checkedOn:checked_on")
          .eq("published", true)
          .not("url", "is", null)
          .order("title"),
      );
      return found.map((link) => ({ ...link, level: link.level || null, subject: link.subject?.name ?? null }));
    },
    colleges: () =>
      ask<College[]>(
        client
          .from("colleges")
          .select("id, name:title, city, state, courses, streams, url, source:source_name, checkedOn:checked_on")
          .eq("published", true)
          .order("title"),
      ),
    opportunities: () =>
      ask<Opportunity[]>(
        client
          .from("opportunities")
          .select("id, kind, title, organisation, eligibility, fee, deadline, url, checkedOn:checked_on, region, sector, stages, publishedOn:published_on, agreedOn:employer_agreed_on")
          .eq("published", true)
          .order("deadline", { nullsFirst: false })
          .order("title"),
      ),
    async savedOpportunities() {
      const found = await ask<{ opportunity_id: string }[]>(client.from("saved_opportunities").select("opportunity_id"));
      return new Set(found.map((s) => s.opportunity_id));
    },
    async setSaved(id, saved) {
      const row = { student_id: (await user()).id, opportunity_id: id };
      const table = client.from("saved_opportunities");
      await ask(saved ? table.upsert(row, { ignoreDuplicates: true }) : table.delete().match(row));
    },
    cv: () => ask<Cv | null>(client.from("student_cvs").select("headline, education, skills, projects, about").maybeSingle()),
    async saveCv(cv) {
      await ask(client.from("student_cvs").upsert({ ...cv, student_id: (await user()).id }));
    },
    applications: () =>
      ask<Application[]>(
        client.from("applications").select("opportunityId:opportunity_id, status, on:applied_on, sentByEduNest:sent_by_edunest").order("applied_on", { ascending: false }),
      ),
    async setApplication(opportunityId, status) {
      const row = { student_id: (await user()).id, opportunity_id: opportunityId };
      const table = client.from("applications");
      await ask(status ? table.upsert({ ...row, status }) : table.delete().match(row));
    },
    async autoApply() {
      const { id, email = "" } = await user();
      const { auto_apply } = await ask<{ auto_apply: boolean }>(client.from("students").select("auto_apply").eq("id", id).single());
      return { on: auto_apply, email };
    },
    async setAutoApply(on) {
      await ask(client.rpc("set_auto_apply", { switch_on: on, i_am_18: on }));
    },
    async reportLink(kind, id, reason) {
      await ask(client.from("content_reports").insert({ [kind === "library" ? "resource_id" : "opportunity_id"]: id, reason }));
    },
  };
}

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import type { Phrase } from "../content/types";
import type { Domain } from "../platform/types";
import { useLoad } from "../useLoad";
import { Failed } from "./Content";
import { rows, server } from "./server";

type LessonRow = { id: string; chapter: string; title: string; position: number; published: boolean };
type CourseRow = {
  id: string;
  domain: Domain;
  title: string;
  subject: string;
  level: string;
  about: string;
  position: number;
  published: boolean;
  lessons: LessonRow[];
};
type QuestionDraft = { prompt: string; options: string[]; answer: number; why: string };

const load = () =>
  rows<CourseRow[]>(
    server()
      .from("courses")
      .select("id, domain, title, subject, level, about, position, published, lessons(id, chapter, title, position, published)")
      .order("position")
      .order("position", { referencedTable: "lessons" }),
  );

/** A short address made from the title, with a few random letters so two lessons can share a title. */
const newId = (title: string) => {
  const words = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 45);
  return `${words || "lesson"}-${crypto.randomUUID().slice(0, 6)}`;
};

/** The id in any kind of YouTube link, the bare id itself, or null. */
export function youTubeId(typed: string): string | null {
  const text = typed.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  return /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(text)?.[1] ?? null;
}

type Editing = { kind: "course"; course: CourseRow | null } | { kind: "lesson"; course: CourseRow; lesson: LessonRow | null } | null;

export function Courses() {
  const { value, problem, reload } = useLoad(load);
  const [editing, setEditing] = useState<Editing>(null);
  if (problem) return <Failed problem={problem} onRetry={reload} />;
  if (!value) return <p>Loading</p>;
  const close = () => setEditing(null);
  const saved = () => {
    close();
    reload();
  };
  return (
    <>
      <div className="bar">
        <p>Students see a course once it is shown and has at least one lesson.</p>
        <button onClick={() => setEditing({ kind: "course", course: null })}>Add a course</button>
      </div>
      {value.map((course) => (
        <section key={course.id} className="course-block" aria-label={course.title}>
          <header>
            <div>
              <h2>{course.title}</h2>
              <p>
                {course.subject}, {course.level}
              </p>
            </div>
            <span className={course.published ? "state on" : "state"}>{course.published ? "Shown to students" : "Hidden"}</span>
            <button className="quiet" onClick={() => setEditing({ kind: "course", course })} aria-label={`Edit ${course.title}`}>
              Edit
            </button>
          </header>
          <ul className="list">
            {course.lessons.map((lesson) => (
              <li key={lesson.id}>
                <div>
                  {lesson.title}
                  <p>
                    {lesson.chapter}
                    {!lesson.published && ", hidden"}
                  </p>
                </div>
                <button className="quiet" onClick={() => setEditing({ kind: "lesson", course, lesson })} aria-label={`Edit ${lesson.title}`}>
                  Edit
                </button>
              </li>
            ))}
          </ul>
          <button className="quiet" onClick={() => setEditing({ kind: "lesson", course, lesson: null })}>
            Add a lesson
          </button>
        </section>
      ))}
      {editing?.kind === "course" && (
        <CourseForm course={editing.course} last={Math.max(0, ...value.map((c) => c.position))} onClose={close} onSaved={saved} />
      )}
      {editing?.kind === "lesson" && <LessonLoader course={editing.course} lesson={editing.lesson} onClose={close} onSaved={saved} />}
    </>
  );
}

type SheetProps = {
  title: string;
  onClose: () => void;
  onSave: () => Promise<unknown>;
  onDelete?: () => Promise<unknown>;
  onSaved: () => void;
  children: ReactNode;
};

/** A dialog with Save, Cancel and, for something that exists, Delete with a second click to confirm. */
function Sheet({ title, onClose, onSave, onDelete, onSaved, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => dialog.current?.showModal(), []);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setProblem("");
    try {
      await work();
      onSaved();
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="sheet-title">
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void run(onSave);
        }}
      >
        <h2 id="sheet-title">{title}</h2>
        {children}
        {problem && <p role="alert">{problem}</p>}
        <div className="actions">
          <button disabled={busy}>Save</button>
          <button type="button" className="quiet" onClick={onClose}>
            Cancel
          </button>
          {onDelete &&
            (deleting ? (
              <button type="button" className="danger" disabled={busy} onClick={() => run(onDelete)}>
                Delete for good
              </button>
            ) : (
              <button type="button" className="quiet danger" onClick={() => setDeleting(true)}>
                Delete
              </button>
            ))}
        </div>
      </form>
    </dialog>
  );
}

function CourseForm(props: { course: CourseRow | null; last: number; onClose: () => void; onSaved: () => void }) {
  const { course } = props;
  const [draft, setDraft] = useState({
    domain: course?.domain ?? "study",
    title: course?.title ?? "",
    subject: course?.subject ?? "",
    level: course?.level ?? "",
    about: course?.about ?? "",
    published: course?.published ?? false,
  });
  const table = server().from("courses");
  return (
    <Sheet
      title={course ? "Edit course" : "Add a course"}
      onClose={props.onClose}
      onSaved={props.onSaved}
      onSave={() =>
        rows(
          course
            ? table.update(draft).eq("id", course.id).select("id").single()
            : table.insert({ ...draft, id: newId(draft.title), position: props.last + 1 }).select("id").single(),
        )
      }
      onDelete={course ? () => rows(table.delete().eq("id", course.id).select("id").single()) : undefined}
    >
      <Text label="Course title" value={draft.title} max={100} onChange={(title) => setDraft({ ...draft, title })} />
      <div className="field">
        <label htmlFor="domain">Area</label>
        <select id="domain" value={draft.domain} onChange={(e) => setDraft({ ...draft, domain: e.target.value as Domain })}>
          <option value="study">Study</option>
          <option value="coding">Coding</option>
          <option value="languages">Languages</option>
        </select>
      </div>
      <Text label="Subject" help="Such as Maths. It also picks the picture." value={draft.subject} max={40} onChange={(subject) => setDraft({ ...draft, subject })} />
      <Text label="Class" help="Such as Class 10, College or All classes" value={draft.level} max={40} onChange={(level) => setDraft({ ...draft, level })} />
      <Text label="What students will learn" long value={draft.about} max={300} onChange={(about) => setDraft({ ...draft, about })} />
      <label className="check">
        <input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />
        Show to students
      </label>
      {course && <small>Deleting a course also deletes its lessons, and what students did in them.</small>}
    </Sheet>
  );
}

const phraseLine = ({ say, means, sound }: Phrase) => [say, means, sound].filter(Boolean).join(" | ");

/** Telugu letters mean a Telugu voice. Anything else is read as English. */
function readPhrase(line: string): Phrase {
  const [say, means, sound] = line.split("|").map((part) => part.trim());
  if (!say || !means) throw new Error(`Write what this means after a | sign: ${line.trim()}`);
  return { say, means, ...(sound && { sound }), lang: /[\u0C00-\u0C7F]/.test(say) ? "te-IN" : "en-IN" };
}

type LessonDraft = { chapter: string; title: string; minutes: number; video: string; notes: string; phrases: string; published: boolean; questions: QuestionDraft[] };
type LessonProps = { course: CourseRow; lesson: LessonRow | null; onClose: () => void; onSaved: () => void };

function LessonLoader(props: LessonProps) {
  const { course, lesson } = props;
  const [fetchDraft] = useState(() => async (): Promise<LessonDraft> => {
    if (!lesson) {
      const chapter = course.lessons.at(-1)?.chapter ?? "";
      return { chapter, title: "", minutes: 10, video: "", notes: "", phrases: "", published: true, questions: [] };
    }
    const [row, questions] = await Promise.all([
      rows<Omit<LessonDraft, "questions" | "video" | "phrases"> & { video: string | null; phrases: Phrase[] }>(
        server().from("lessons").select("chapter, title, minutes, video, notes, phrases, published").eq("id", lesson.id).single(),
      ),
      rows<QuestionDraft[]>(server().from("questions").select("prompt, options, answer, why").eq("lesson_id", lesson.id).order("position")),
    ]);
    return { ...row, video: row.video ?? "", phrases: row.phrases.map(phraseLine).join("\n"), questions };
  });
  const { value, problem, reload } = useLoad(fetchDraft);
  if (problem) return <Failed problem={problem} onRetry={reload} />;
  return value && <LessonForm {...props} start={value} />;
}

function LessonForm({ course, lesson, start, onClose, onSaved }: LessonProps & { start: LessonDraft }) {
  const [draft, setDraft] = useState(start);
  const setQuestion = (index: number, change: Partial<QuestionDraft>) =>
    setDraft({ ...draft, questions: draft.questions.map((q, i) => (i === index ? { ...q, ...change } : q)) });

  async function save() {
    const video = draft.video.trim() ? youTubeId(draft.video) : null;
    if (draft.video.trim() && !video) throw new Error("That is not a YouTube link. Copy it from YouTube's Share button.");
    const questions = draft.questions.map((q) => ({ ...q, options: q.options.map((o) => o.trim()) }));
    if (questions.some((q) => !q.prompt.trim() || q.options.some((o) => !o))) throw new Error("Fill in every question and all its answers.");
    const phrases = draft.phrases.split("\n").filter((line) => line.trim()).map(readPhrase);
    const row = { chapter: draft.chapter, title: draft.title, minutes: draft.minutes, notes: draft.notes, phrases, published: draft.published, video };
    const id = lesson?.id ?? newId(draft.title);
    await rows(
      server().rpc("admin_save_lesson", {
        lesson: { ...row, id, course_id: course.id, position: lesson?.position ?? (course.lessons.at(-1)?.position ?? -1) + 1 },
        questions,
      }),
    );
  }

  return (
    <Sheet
      title={lesson ? "Edit lesson" : `Add a lesson to ${course.title}`}
      onClose={onClose}
      onSaved={onSaved}
      onSave={save}
      onDelete={lesson ? () => rows(server().from("lessons").delete().eq("id", lesson.id).select("id").single()) : undefined}
    >
      <Text label="Chapter" value={draft.chapter} max={80} onChange={(chapter) => setDraft({ ...draft, chapter })} />
      <Text label="Lesson title" value={draft.title} max={120} onChange={(title) => setDraft({ ...draft, title })} />
      <div className="field">
        <label htmlFor="minutes">Minutes</label>
        <input id="minutes" type="number" min={1} max={180} required value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: Number(e.target.value) })} />
      </div>
      <Text
        label="YouTube link"
        help="It plays inside the lesson. Only use videos whose owner allows embedding."
        optional
        value={draft.video}
        onChange={(video) => setDraft({ ...draft, video })}
      />
      <Text
        label="Notes"
        help="Start a line with ## for a heading or - for a list. Put **two stars** around bold words."
        long
        optional
        rows={12}
        value={draft.notes}
        onChange={(notes) => setDraft({ ...draft, notes })}
      />
      <Text
        label="Phrases to say aloud"
        help="One on each line: the phrase | what it means | how it sounds. The last part may be left out."
        long
        optional
        rows={6}
        value={draft.phrases}
        onChange={(phrases) => setDraft({ ...draft, phrases })}
      />
      {draft.questions.map((question, i) => (
        <fieldset key={i} className="question">
          <legend>Question {i + 1}</legend>
          <Text label="Question" value={question.prompt} max={500} onChange={(prompt) => setQuestion(i, { prompt })} />
          {question.options.map((option, o) => (
            <div key={o} className="option">
              <input
                type="radio"
                name={`answer-${i}`}
                aria-label={`Answer ${o + 1} is correct`}
                checked={question.answer === o}
                onChange={() => setQuestion(i, { answer: o })}
              />
              <input
                aria-label={`Question ${i + 1}, answer ${o + 1}`}
                required
                value={option}
                onChange={(e) => setQuestion(i, { options: question.options.map((old, j) => (j === o ? e.target.value : old)) })}
              />
            </div>
          ))}
          <small>Pick the circle next to the correct answer.</small>
          <Text label="Why it is correct" optional value={question.why} max={500} onChange={(why) => setQuestion(i, { why })} />
          <button type="button" className="quiet danger" onClick={() => setDraft({ ...draft, questions: draft.questions.filter((_, j) => j !== i) })}>
            Remove this question
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        className="quiet"
        onClick={() => setDraft({ ...draft, questions: [...draft.questions, { prompt: "", options: ["", "", "", ""], answer: 0, why: "" }] })}
      >
        Add a question
      </button>
      <label className="check">
        <input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />
        Show to students
      </label>
    </Sheet>
  );
}

type TextProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
  max?: number;
  long?: boolean;
  rows?: number;
  optional?: boolean;
};

function Text({ label, value, onChange, help, max, long, rows: height = 3, optional }: TextProps) {
  const shared = { required: !optional, maxLength: max, value };
  return (
    <div className="field">
      <label>
        {label}
        {optional && <span> (optional)</span>}
        {long ? (
          <textarea {...shared} rows={height} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <input {...shared} onChange={(e) => onChange(e.target.value)} />
        )}
      </label>
      {help && <small>{help}</small>}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { count } from "../format";
import { platform } from "../platform";
import type { Course, Me, PlayItem, PlayKind, Round, RoundResult } from "../platform/types";
import { useStudyTime } from "../room/useStudyTime";
import { StudyGate } from "../study/StudyMode";
import { Alert, Bar, Pills, useAction } from "../ui";
import { type Learning } from "./courses";
import { Ranks } from "./Ranks";

const kinds: Record<PlayKind, { name: string; about: string; empty: string }> = {
  quiz: { name: "Quick quiz", about: "Up to 10 questions", empty: "No questions here yet" },
  words: { name: "Word puzzle", about: "5 words to put in order from their letters", empty: "No words here yet" },
  mistakes: { name: "Fix my mistakes", about: "Questions you got wrong last time", empty: "No mistakes left" },
};

type Props = { me: Me; parts: string[]; onChanged: () => Promise<void> } & Learning;

/** Rounds made only from the lessons the student has finished. */
export function Play({ me, courses, done, parts, onChanged }: Props) {
  const [kind, subject] = parts;
  if (kind === "ranks") return <Ranks me={me} courses={courses} onChanged={onChanged} />;
  if (done.lessons.size === 0) {
    return (
      <>
        <h1>Finish a lesson first</h1>
        <p>Quizzes and puzzles come only from what you have studied. Fifteen minutes are enough to begin.</p>
        <p>
          <a className="button" href="#/study">
            Choose a lesson
          </a>
        </p>
      </>
    );
  }
  if (kind in kinds) {
    return (
      <StudyGate>
        <Rounds key={`${kind} ${subject}`} me={me} kind={kind as PlayKind} subject={subject ? decodeURIComponent(subject) : null} />
      </StudyGate>
    );
  }
  return <Menu courses={courses.filter((c) => c.lessons.some((l) => done.lessons.has(l.id)))} />;
}

function Menu({ courses }: { courses: Course[] }) {
  const [subject, setSubject] = useState("all");
  const subjects = [...new Set(courses.map((c) => c.subject))];
  const end = subject === "all" ? "" : `/${encodeURIComponent(subject)}`;
  return (
    <>
      <h1>Quiz and puzzles</h1>
      <p>Everything here comes from lessons you have finished.</p>
      <Pills label="Subject" options={[["all", "All subjects"], ...subjects.map((s) => [s, s] as const)]} value={subject} onChange={setSubject} />
      <ul className="rounds">
        {Object.entries(kinds).map(([kind, { name, about }]) => (
          <li key={kind} className={kind}>
            <a href={`#/play/${kind}${end}`}>
              <strong>{name}</strong>
              <span>{about}</span>
            </a>
          </li>
        ))}
      </ul>
      <p>
        <a href="#/play/ranks">Ranks in your class</a>
      </p>
    </>
  );
}

function Rounds({ me, kind, subject }: { me: Me; kind: PlayKind; subject: string | null }) {
  useStudyTime(me, subject ?? "Quiz and puzzles", useRef(0));
  const [round, setRound] = useState<Round | null | "loading">("loading");
  const [result, setResult] = useState<RoundResult | null>(null);
  const { busy, problem, run } = useAction();
  const asked = useRef(false);

  const begin = () =>
    run(async () => {
      setRound(await platform.startRound(kind, subject));
      setResult(null);
    });
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    void begin();
  });

  if (round === "loading") {
    return problem ? (
      <div role="alert">
        <p>{problem}</p>
        <button onClick={begin}>Try again</button>
      </div>
    ) : (
      <p className="loading">Loading</p>
    );
  }
  if (!round) {
    return (
      <>
        <h1>{kinds[kind].empty}</h1>
        <p>{kind === "mistakes" ? "Every question you got wrong is fixed." : "Finish a lesson in this subject to get some."}</p>
        <p>
          <a className="button" href="#/play">
            Back to quizzes
          </a>
        </p>
      </>
    );
  }
  if (!result) {
    const finish = (answers: Answers) => run(async () => setResult(await platform.finishRound(round.id, answers)));
    return <Questions key={round.id} round={round} busy={busy} problem={problem} onFinish={finish} />;
  }
  return (
    <>
      <div className="outcome" role="status">
        <h1>
          {result.right} of {result.total} right
        </h1>
        <p>{result.points > 0 ? `${result.points} points` : "No new points. Each question gives points once a week."}</p>
      </div>
      <Alert>{problem}</Alert>
      <div className="actions">
        <button disabled={busy} onClick={begin}>
          Another round
        </button>
        <a href="#/play">Back to quizzes</a>
      </div>
      <ol className="marked">
        {result.results.map((r) => (
          <li key={r.id} className={r.correct ? "right" : "wrong"}>
            <p>{round.items.find((i) => i.id === r.id)!.prompt}</p>
            <strong>
              {r.correct ? "Right: " : "Answer: "}
              {r.answer}
            </strong>
            {!r.correct && r.why && <p>{r.why}</p>}
          </li>
        ))}
      </ol>
    </>
  );
}

type Answers = Record<string, string | number>;

function Questions(props: { round: Round; busy: boolean; problem: string; onFinish: (answers: Answers) => void }) {
  const { items } = props.round;
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const item = items[at];
  const answer = answers[item.id];
  const set = (value: string | number) => setAnswers({ ...answers, [item.id]: value });
  const isLast = at === items.length - 1;
  const ready = item.options ? answer !== undefined : String(answer ?? "").length === item.letters!.length;

  useEffect(() => heading.current?.focus(), [at]);
  return (
    <div className="question-page">
      <div>
        <p>{`${at + 1} of ${items.length}`}</p>
        <Bar part={at / items.length} label={count(at, "answer")} />
      </div>
      <div role="group" aria-labelledby="prompt">
        <h1 id="prompt" ref={heading} tabIndex={-1}>
          {item.prompt}
        </h1>
        {item.options ? (
          <div className="options">
            {item.options.map((option, i) => (
              <label key={i}>
                <input type="radio" name={item.id} checked={answer === i} onChange={() => set(i)} />
                {option}
              </label>
            ))}
          </div>
        ) : (
          <Letters key={item.id} item={item} onChange={set} />
        )}
      </div>
      <Alert>{props.problem}</Alert>
      <div className="actions">
        <button disabled={!ready || props.busy} onClick={() => (isLast ? props.onFinish(answers) : setAt(at + 1))}>
          {isLast ? "Finish the round" : "Next"}
        </button>
        {!ready && (
          <button
            className="quiet"
            disabled={props.busy}
            onClick={() => {
              const skipped = { ...answers };
              delete skipped[item.id];
              setAnswers(skipped);
              if (isLast) props.onFinish(skipped);
              else setAt(at + 1);
            }}
          >
            Skip
          </button>
        )}
      </div>
    </div>
  );
}

/** Spelling by tapping, so the phone's keyboard cannot suggest the word. */
function Letters({ item, onChange }: { item: PlayItem; onChange: (word: string) => void }) {
  const letters = [...item.letters!.toUpperCase()];
  const [used, setUsed] = useState<number[]>([]);
  const change = (next: number[]) => {
    setUsed(next);
    onChange(next.map((i) => letters[i]).join(""));
  };
  return (
    <div className="letters">
      <output aria-label="Your word">{used.map((i) => letters[i]).join("")}</output>
      <div>
        {letters.map((letter, i) => (
          <button key={i} aria-label={`Letter ${letter}`} disabled={used.includes(i)} onClick={() => change([...used, i])}>
            {letter}
          </button>
        ))}
      </div>
      <button className="quiet" disabled={used.length === 0} onClick={() => change(used.slice(0, -1))}>
        Take one back
      </button>
    </div>
  );
}

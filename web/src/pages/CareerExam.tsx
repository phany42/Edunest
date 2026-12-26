import { useEffect, useRef, useState } from "react";
import { type ExamSubject, examSubjects, type Marks, type Stream, streams, strongest, suggest } from "../career/suggest";
import { streamNames } from "../career/streams";
import { platform } from "../platform";
import type { Me, Question } from "../platform/types";
import { go } from "../route";
import { Alert, Bar, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";

type Kept = { at: number; answers: Record<string, number>; likes: Stream[] };
const nothing: Kept = { at: 0, answers: {}, likes: [] };
const loadQuestions = () => platform.careerQuestions();

/** Kept on this device until the exam is finished, so a student can stop and carry on. */
const keyFor = (me: Me) => `edunest.career-exam.${me.id}`;

export function CareerExam({ me }: { me: Me }) {
  const questions = useLoad(loadQuestions);
  return <Loaded from={questions}>{(list) => <Exam me={me} questions={list} />}</Loaded>;
}

function Exam({ me, questions }: { me: Me; questions: (Question & { subject: ExamSubject })[] }) {
  const [kept, setKept] = useState<Kept>(() => JSON.parse(localStorage.getItem(keyFor(me)) ?? "null") ?? nothing);
  const heading = useRef<HTMLHeadingElement>(null);
  const { busy, problem, run } = useAction();
  const { at, answers, likes } = kept;
  const subject = examSubjects[at] as ExamSubject | undefined;

  function change(part: Partial<Kept>) {
    const next = { ...kept, ...part };
    localStorage.setItem(keyFor(me), JSON.stringify(next));
    setKept(next);
  }
  useEffect(() => {
    scrollTo(0, 0);
    heading.current?.focus();
  }, [at]);

  const finish = () =>
    run(async () => {
      await platform.finishCareerExam(answers, likes);
      localStorage.removeItem(keyFor(me));
      go("career/result", true);
    });

  return (
    <div className="exam">
      <div>
        <p>{`Part ${at + 1} of ${examSubjects.length + 1}`}</p>
        <Bar part={at / (examSubjects.length + 1)} label={`${at} parts done`} />
      </div>
      <h1 ref={heading} tabIndex={-1}>
        {subject ?? "What do you enjoy?"}
      </h1>
      {subject ? (
        <>
          <p>Leave a question empty if you do not know it. A guess makes the result less useful to you.</p>
          {questions
            .filter((q) => q.subject === subject)
            .map((q, i) => (
              <fieldset key={q.id}>
                <legend>{`${i + 1}. ${q.prompt}`}</legend>
                <div className="options">
                  {q.options.map((option, n) => (
                    <label key={n}>
                      <input
                        type="radio"
                        name={q.id}
                        checked={answers[q.id] === n}
                        onChange={() => change({ answers: { ...answers, [q.id]: n } })}
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
        </>
      ) : (
        <>
          <p>Pick any stream you would like to study, or none. What you like counts a little.</p>
          <div className="options">
            {streams.map((stream) => (
              <label key={stream}>
                <input
                  type="checkbox"
                  checked={likes.includes(stream)}
                  onChange={(e) => change({ likes: e.target.checked ? [...likes, stream] : likes.filter((s) => s !== stream) })}
                />
                {stream}: {streamNames[stream]}
              </label>
            ))}
          </div>
        </>
      )}
      <Alert>{problem}</Alert>
      <div className="actions">
        {subject ? (
          <button onClick={() => change({ at: at + 1 })}>Next</button>
        ) : (
          <button disabled={busy} onClick={finish}>
            See my result
          </button>
        )}
        {at > 0 && (
          <button className="quiet" disabled={busy} onClick={() => change({ at: at - 1 })}>
            Back
          </button>
        )}
      </div>
    </div>
  );
}

const loadResult = async () => ({ result: await platform.careerResult() });

export function CareerResult() {
  const loaded = useLoad(loadResult);
  return (
    <Loaded from={loaded}>
      {({ result }) =>
        result ? (
          <Result {...result} />
        ) : (
          <>
            <h1>You have no result yet</h1>
            <p>
              <a className="button" href="#/career/exam">
                Take the career exam
              </a>
            </p>
          </>
        )
      }
    </Loaded>
  );
}

function Result({ marks, likes }: { marks: Marks; likes: Stream[] }) {
  const fits = suggest(marks, likes);
  const [first, second] = strongest(marks);
  const best = fits[0].stream;
  // Every part at zero says nothing about a student, so it must not sound like advice.
  const blank = examSubjects.every((s) => marks[s] === 0);
  return (
    <>
      <div className="outcome">
        <h1>{blank ? "This result cannot suggest a stream" : `${best} fits you best`}</h1>
        <p>
          {blank
            ? "No question was answered right. Try again when you have more time."
            : `because your strongest subjects were ${first} and ${second}${likes.includes(best) ? `, and you said you like ${best}` : ""}.`}
        </p>
        <p>
          <strong>This is a suggestion. You choose.</strong> No stream is closed to you.
        </p>
      </div>
      <section>
        <h2>All five streams</h2>
        <ul className="fits">
          {fits.map(({ stream, fit }) => (
            <li key={stream}>
              <a href={`#/career/paths/${stream}`}>
                <strong>{stream}</strong>
                <span>{streamNames[stream]}</span>
                {!blank && <b>{fit}% fit</b>}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Your marks</h2>
        <ul className="rows">
          {examSubjects.map((subject) => (
            <li key={subject}>
              {subject}
              <Bar part={marks[subject] / 100} label={`${marks[subject]}% right`} />
              <b>{marks[subject]}%</b>
            </li>
          ))}
        </ul>
      </section>
      <p>
        <a href="#/career/exam">Take it again</a>
      </p>
    </>
  );
}

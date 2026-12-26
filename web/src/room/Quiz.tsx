import { useState } from "react";
import { platform } from "../platform";
import type { Lesson, QuizResult } from "../platform/types";
import { Alert, useAction } from "../ui";

export function Quiz({ lesson, onMarked }: { lesson: Lesson; onMarked: (result: QuizResult) => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const { busy, problem, run } = useAction();
  const left = lesson.questions.length - Object.keys(answers).length;

  const mark = () =>
    run(async () => {
      const marked = await platform.submitQuiz(lesson.id, answers);
      setResult(marked);
      onMarked(marked);
    });

  return (
    <section className="quiz" aria-labelledby="quiz-title">
      <h2 id="quiz-title">Check yourself</h2>
      {lesson.questions.map((question, number) => {
        const marked = result?.results.find((r) => r.id === question.id);
        return (
          <fieldset key={question.id} disabled={result !== null}>
            <legend>
              {number + 1}. {question.prompt}
            </legend>
            {question.options.map((option, i) => {
              const state = marked && (i === marked.answer ? "right" : i === answers[question.id] ? "wrong" : undefined);
              return (
                <label key={i} className={state}>
                  <input
                    type="radio"
                    name={question.id}
                    checked={answers[question.id] === i}
                    onChange={() => setAnswers({ ...answers, [question.id]: i })}
                  />
                  {option}
                  {state === "right" && <b>Correct answer</b>}
                  {state === "wrong" && <b>Your answer</b>}
                </label>
              );
            })}
            {marked && <p className="why">{marked.why}</p>}
          </fieldset>
        );
      })}
      <Alert>{problem}</Alert>
      {result ? (
        <div className="score" role="status">
          <strong>
            {result.score} of {result.total} right
          </strong>
          <button
            className="quiet"
            onClick={() => {
              setAnswers({});
              setResult(null);
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <button disabled={busy || left > 0} onClick={mark}>
          {left > 0 ? `Answer ${left} more to check` : "Check my answers"}
        </button>
      )}
    </section>
  );
}

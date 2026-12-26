import { subjectColour } from "../art";
import { count, duration, weekday } from "../format";
import type { DayReport, Report } from "../platform/types";
import { Bar } from "../ui";

/** One student's week, the same for the student and the parent. */
export function ReportView({ report }: { report: Report }) {
  const most = Math.max(1, ...report.days.map((d) => d.studiedMs));
  const subjectMost = Math.max(1, ...report.subjects.map((s) => s.studiedMs));
  return (
    <div className="report">
      <Today day={report.today} />
      <dl className="figures">
        <div>
          <dt>Studied this week</dt>
          <dd>{duration(report.studiedMs)}</dd>
        </div>
        <div>
          <dt>Lessons this week</dt>
          <dd>{report.lessonsThisWeek}</dd>
        </div>
        <div>
          <dt>Quiz answers right</dt>
          <dd>{report.quizPercent === null ? "None yet" : `${report.quizPercent}%`}</dd>
        </div>
        <div>
          <dt>Left a lesson</dt>
          <dd>{report.timesLeft === 0 ? "Never" : count(report.timesLeft, "time")}</dd>
        </div>
        <div>
          <dt>Days in a row</dt>
          <dd>{report.streak}</dd>
        </div>
      </dl>

      <section>
        <h2>Study time each day</h2>
        <ol className="days">
          {report.days.map((day) => (
            <li key={day.day} aria-label={`${weekday(day.day, "long")}: ${duration(day.studiedMs)}`}>
              <span>{day.studiedMs >= 60_000 ? Math.floor(day.studiedMs / 60_000) : ""}</span>
              <i style={{ height: `${(100 * day.studiedMs) / most}%` }} />
              <b>{weekday(day.day)}</b>
            </li>
          ))}
        </ol>
        <p className="hint">Minutes a day, over the last 7 days.</p>
      </section>

      {report.subjects.length > 0 && (
        <section>
          <h2>Time by subject</h2>
          <ul className="rows">
            {report.subjects.map((s) => (
              <li key={s.subject}>
                <span>{s.subject}</span>
                <div className="progress" aria-hidden="true">
                  <i style={{ width: `${(100 * s.studiedMs) / subjectMost}%`, background: subjectColour(s.subject) }} />
                </div>
                <b>{duration(s.studiedMs)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      {report.strengthen.length > 0 && (
        <section>
          <h2>Subjects to strengthen</h2>
          <ul className="rows">
            {report.strengthen.map((s) => (
              <li key={s.subject}>
                <span>{s.subject}</span>
                <Bar part={s.percent / 100} label={`${s.percent}% right`} />
                <b>{s.percent}% right</b>
              </li>
            ))}
          </ul>
          <p className="hint">Answers of the last 30 days. Fix my mistakes, in Quiz, asks the wrong ones again.</p>
        </section>
      )}

      {report.courses.length > 0 && (
        <section>
          <h2>Courses started</h2>
          <ul className="rows">
            {report.courses.map((c) => (
              <li key={c.title}>
                <span>{c.title}</span>
                <Bar part={c.done / c.total} label={`${c.done} of ${c.total} lessons done`} />
                <b>
                  {c.done} of {c.total}
                </b>
              </li>
            ))}
          </ul>
        </section>
      )}

      {report.quizzes.length > 0 && (
        <section>
          <h2>Quiz scores</h2>
          <table>
            <thead>
              <tr>
                <th>Lesson</th>
                <th>Subject</th>
                <th>Best score</th>
              </tr>
            </thead>
            <tbody>
              {report.quizzes.map((q) => (
                <tr key={q.lesson} className={q.score * 2 < q.total ? "low" : undefined}>
                  <td>{q.lesson}</td>
                  <td>{q.subject}</td>
                  <td>
                    {q.score} of {q.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

function Today({ day }: { day: DayReport }) {
  if (day.studiedMs === 0 && day.lessons.length === 0 && day.answered === 0) return null;
  const facts = [
    `Studied for ${duration(day.studiedMs)}.`,
    day.lessons.length > 0 && `Finished ${day.lessons.map((title) => `“${title}”`).join(", ")}.`,
    day.answered > 0 && `${day.right} of ${count(day.answered, "answer")} right.`,
    day.timesLeft > 0 && `Left a lesson ${count(day.timesLeft, "time")}.`,
    day.endedEarly > 0 && `Ended study time early ${count(day.endedEarly, "time")}.`,
  ].filter(Boolean);
  return (
    <section className="today">
      <h2>Today</h2>
      <ul>
        {facts.map((fact) => (
          <li key={String(fact)}>{fact}</li>
        ))}
      </ul>
    </section>
  );
}

import { type Exam, otherPaths, paths } from "../career/paths";
import { streamNames } from "../career/streams";
import type { Stream } from "../career/suggest";
import { showDate } from "../format";
import { platform } from "../platform";
import { Loaded } from "../ui";
import { useLoad } from "../useLoad";

const loadColleges = () => platform.colleges();

const Checked = ({ source, checkedOn }: { source: string; checkedOn: string }) => (
  <small>
    From {source}. Checked {showDate(checkedOn)}
  </small>
);

/** From one stream to its degrees, entrance exams, colleges and scholarships. */
export function PathPage({ stream }: { stream: Stream }) {
  const colleges = useLoad(loadColleges);
  const { degrees, exams } = paths[stream];
  return (
    <>
      <div>
        <h1>{stream}</h1>
        <p>{streamNames[stream]}</p>
      </div>
      <section aria-labelledby="degrees">
        <h2 id="degrees">Degrees</h2>
        <p className="hint">After Class 12 you may also choose a degree from another field, such as commerce after science.</p>
        <ul className="degrees">
          {degrees.map(({ name, years, leadsTo }) => (
            <li key={name}>
              <strong>{name}</strong>
              <span>{years} years</span>
              <p>{leadsTo.join(", ")}</p>
            </li>
          ))}
        </ul>
        <p className="hint">Some colleges teach a three-year degree in four years, with honours.</p>
      </section>
      <section aria-labelledby="exams">
        <h2 id="exams">Entrance exams</h2>
        <p className="hint">Dates change every year, so read them on the official site.</p>
        <ul className="links">
          {exams.map((exam) => (
            <ExamItem key={exam.name} exam={exam} />
          ))}
        </ul>
      </section>
      <section aria-labelledby="colleges">
        <h2 id="colleges">Colleges</h2>
        <p className="hint">A few well-known ones to begin with, not a full list and not a ranking.</p>
        <Loaded from={colleges}>
          {(list) => (
            <ul className="links">
              {list
                .filter((c) => c.streams.includes(stream))
                .map((c) => (
                  <li key={c.id}>
                    <h3>{c.name}</h3>
                    <p>
                      {c.city}, {c.state}
                    </p>
                    <p>{c.courses.join(", ")}</p>
                    <Checked {...c} />
                    <div className="actions">
                      <a className="button" href={c.url} target="_blank" rel="noreferrer">
                        Open official site
                      </a>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </Loaded>
      </section>
      <p>
        <a className="button" href="#/career/openings/scholarship">
          See scholarships
        </a>
      </p>
    </>
  );
}

export function OtherPaths() {
  return (
    <>
      <h1>Polytechnic and ITI</h1>
      <p>Both start after Class 10 and lead to work sooner. You can still get a degree later.</p>
      {otherPaths.map(({ name, about, next, exam }) => (
        <section key={name}>
          <h2>{name}</h2>
          <p>{about}</p>
          <p>{next}</p>
          <ul className="links">
            <ExamItem exam={exam} />
          </ul>
        </section>
      ))}
    </>
  );
}

const ExamItem = ({ exam }: { exam: Exam }) => (
  <li>
    <h3>
      <a href={exam.url} target="_blank" rel="noreferrer">
        {exam.name}
      </a>
    </h3>
    <p>{exam.for}</p>
    <Checked {...exam} />
  </li>
);

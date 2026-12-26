import { streamNames } from "../career/streams";
import { type Stream, streams, suggest } from "../career/suggest";
import { platform } from "../platform";
import type { Me } from "../platform/types";
import { Loaded } from "../ui";
import { useLoad } from "../useLoad";
import { Applications, Apply, CvPage } from "./Applications";
import { CareerExam, CareerResult } from "./CareerExam";
import { Openings } from "./Openings";
import { OtherPaths, PathPage } from "./Path";

export function Career({ me, parts }: { me: Me; parts: string[] }) {
  const [page, name] = parts;
  if (page === "exam") return <CareerExam me={me} />;
  if (page === "result") return <CareerResult />;
  if (page === "openings") return <Openings key={name} me={me} start={name} />;
  if (page === "apply") return <Apply me={me} id={decodeURIComponent(name ?? "")} />;
  if (page === "profile") return <CvPage />;
  if (page === "applications") return <Applications />;
  if (page === "paths") return streams.includes(name as Stream) ? <PathPage stream={name as Stream} /> : <OtherPaths />;
  return <Guidance />;
}

const loadResult = async () => ({ result: await platform.careerResult() });

function Guidance() {
  const loaded = useLoad(loadResult);
  return (
    <>
      <h1>Career guidance</h1>
      <Loaded from={loaded}>
        {({ result }) => (
          <section className="exam-card">
            <h2>{result ? `${suggest(result.marks, result.likes)[0].stream} fits you best` : "Which stream after Class 10?"}</h2>
            <p>
              {result
                ? "From your career exam. You can still choose any stream."
                : "36 questions from six subjects, in about 25 minutes. You can stop and carry on later."}
            </p>
            <a className="button" href={result ? "#/career/result" : "#/career/exam"}>
              {result ? "See my result" : "Take the career exam"}
            </a>
          </section>
        )}
      </Loaded>
      <section>
        <h2>Look at a path</h2>
        <ul className="fits plain">
          {streams.map((stream) => (
            <li key={stream}>
              <a href={`#/career/paths/${stream}`}>
                <strong>{stream}</strong>
                <span>{streamNames[stream]}</span>
              </a>
            </li>
          ))}
          <li>
            <a href="#/career/paths/other">
              <strong>Other</strong>
              <span>Polytechnic and ITI</span>
            </a>
          </li>
        </ul>
      </section>
      <section>
        <h2>Scholarships, internships and jobs</h2>
        <p>
          <a className="button" href="#/career/openings">
            See what is open
          </a>
        </p>
        <div className="actions">
          <a href="#/career/applications">My applications</a>
          <a href="#/career/profile">My application profile</a>
        </div>
      </section>
    </>
  );
}

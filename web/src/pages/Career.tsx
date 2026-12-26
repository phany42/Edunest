import { platform } from "../platform";
import type { Me } from "../platform/types";
import { suggest } from "../career/suggest";
import { Loaded } from "../ui";
import { useLoad } from "../useLoad";
import { CareerExam, CareerResult } from "./CareerExam";
import { Openings } from "./Openings";

export function Career({ me, parts }: { me: Me; parts: string[] }) {
  const [page] = parts;
  if (page === "exam") return <CareerExam me={me} />;
  if (page === "result") return <CareerResult />;
  if (page === "openings") return <Openings />;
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
        <h2>Scholarships, internships and jobs</h2>
        <p>
          <a href="#/career/openings">See what is open</a>
        </p>
      </section>
    </>
  );
}

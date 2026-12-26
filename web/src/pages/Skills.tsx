import type { Learning } from "./courses";
import { Shelf } from "./courses";

/** Coding and spoken languages, for any class. */
export function Skills({ courses, done }: Learning) {
  return (
    <>
      <h1>Coding and languages</h1>
      <p>These are for every class. Start anywhere.</p>
      <Shelf title="Coding" courses={courses.filter((c) => c.domain === "coding")} done={done} />
      <Shelf title="Spoken languages" courses={courses.filter((c) => c.domain === "languages")} done={done} />
    </>
  );
}

import { useState } from "react";
import { letterFor } from "../../../supabase/functions/_shared/letter";
import { platform } from "../platform";
import type { Me, Opportunity } from "../platform/types";
import { Alert, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";

const load = async () => {
  const [cv, state] = await Promise.all([platform.cv(), platform.autoApply()]);
  return { cv, ...state };
};

/** The same classes as private.stages_for in the database. EduNest writes to employers for adults only. */
export const mayAutoApply = (me: Me) => me.level === "College" || me.level === "Job exams";

export function AutoApply({ me, openings }: { me: Me; openings: Opportunity[] }) {
  const loaded = useLoad(load);
  const [adult, setAdult] = useState(false);
  const { busy, problem, run } = useAction();
  const agreed = openings.filter((o) => o.kind === "internship" && o.agreedOn);
  const change = (on: boolean) =>
    run(async () => {
      await platform.setAutoApply(on);
      setAdult(false);
      loaded.reload();
    });

  return (
    <section className="auto-apply" aria-labelledby="auto-apply">
      <h2 id="auto-apply">Apply for me by email</h2>
      <p>
        EduNest can email your letter to employers who have agreed to it. It picks internships that suit your studies, at most 5 a day, and tells you
        about each one. {agreed.length === 0 ? "No employer has agreed yet." : `Employers who agreed so far: ${agreed.length}.`}
      </p>
      <Loaded from={loaded}>
        {({ cv, on, email }) => {
          if (on)
            return (
              <>
                <p role="status">
                  <strong>This is on.</strong> You find what was sent under <a href="#/career/applications">My applications</a>.
                  {platform.practice && " In this practice version nothing is really sent."}
                </p>
                <button className="outline" disabled={busy} onClick={() => change(false)}>
                  Switch it off
                </button>
              </>
            );
          if (!cv?.headline.trim())
            return (
              <p>
                The letter comes from your profile. <a href="#/career/profile">Write my profile</a>
              </p>
            );
          return (
            <>
              <p>This is what an employer gets, with their own name and internship in it:</p>
              <blockquote className="letter-shown">
                {letterFor(me.name, cv, agreed[0] ?? { title: "the internship", organisation: "the employer" }, email)}
              </blockquote>
              <label className="check">
                <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />I am 18 or older
              </label>
              <button disabled={busy || !adult} onClick={() => change(true)}>
                Switch it on
              </button>
            </>
          );
        }}
      </Loaded>
      <Alert>{problem}</Alert>
    </section>
  );
}

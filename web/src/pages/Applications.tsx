import { useState } from "react";
import { letterFor } from "../../../supabase/functions/_shared/letter";
import { showDate } from "../format";
import { platform } from "../platform";
import type { ApplicationStatus, Cv, Me, Opportunity } from "../platform/types";
import { go } from "../route";
import { Alert, Form, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";

const loadForApplying = async () => {
  const [items, cv] = await Promise.all([platform.opportunities(), platform.cv()]);
  return { items, cv };
};

/** A letter for one opening, then the official site. This page sends nothing by itself. */
export function Apply({ me, id }: { me: Me; id: string }) {
  const loaded = useLoad(loadForApplying);
  return (
    <Loaded from={loaded}>
      {({ items, cv }) => {
        const opening = items.find((o) => o.id === id);
        if (!opening) return <h1>This opening is not here any more</h1>;
        if (!cv) return <CvForm cv={null} title="First, tell EduNest about you" onSaved={loaded.reload} />;
        return <Letter opening={opening} text={letterFor(me.name, cv, opening)} />;
      }}
    </Loaded>
  );
}

function Letter({ opening, text }: { opening: Opportunity; text: string }) {
  const [letter, setLetter] = useState(text);
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState(true);
  const { busy, problem, run } = useAction();
  return (
    <>
      <div>
        <h1>{opening.title}</h1>
        <p>{opening.organisation}</p>
      </div>
      <div className="field letter">
        <label htmlFor="letter">Your letter</label>
        <textarea id="letter" rows={14} value={letter} onChange={(e) => setLetter(e.target.value)} />
        <small>Read it and change what you like. Many government sites have their own form, and then you only need the facts.</small>
      </div>
      <div className="actions">
        <a
          className="button"
          href={opening.url}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            navigator.clipboard.writeText(letter).catch(() => setCopied(false));
            setAsking(true);
          }}
        >
          Copy the letter and open the official site
        </a>
        <a href="#/career/profile">Change my profile</a>
      </div>
      {!copied && <p role="alert">The letter could not be copied. Select it above and copy it.</p>}
      {asking && (
        <section className="did-apply">
          <h2>Did you apply?</h2>
          <div className="actions">
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await platform.setApplication(opening.id, "applied");
                  go("career/applications");
                })
              }
            >
              Yes, I applied
            </button>
            <button className="quiet" disabled={busy} onClick={() => setAsking(false)}>
              Not yet
            </button>
          </div>
          <Alert>{problem}</Alert>
        </section>
      )}
    </>
  );
}

const loadCv = async () => ({ cv: await platform.cv() });

export function CvPage() {
  const loaded = useLoad(loadCv);
  return <Loaded from={loaded}>{({ cv }) => <CvForm cv={cv} title="My application profile" onSaved={() => history.back()} />}</Loaded>;
}

const parts: { name: keyof Cv; label: string; help: string; rows: number; max: number }[] = [
  { name: "headline", label: "What you are", help: "Such as: final year B.Com. student", rows: 1, max: 200 },
  { name: "education", label: "Education", help: "Degree, college, year and marks", rows: 3, max: 1000 },
  { name: "skills", label: "Skills", help: "Such as: Python, Excel, Telugu and English", rows: 3, max: 1000 },
  { name: "projects", label: "Projects and work", help: "What you made or did, and what came of it", rows: 4, max: 2000 },
  { name: "about", label: "Why this work interests you", help: "Two or three sentences", rows: 4, max: 2000 },
];

function CvForm({ cv, title, onSaved }: { cv: Cv | null; title: string; onSaved: () => void }) {
  const [values, setValues] = useState<Cv>(cv ?? { headline: "", education: "", skills: "", projects: "", about: "" });
  const { busy, problem, run } = useAction();
  return (
    <>
      <div>
        <h1>{title}</h1>
        <p>Every letter uses this. Only you can see it. Do not write an Aadhaar number or bank details.</p>
      </div>
      <Form
        onSubmit={() =>
          run(async () => {
            await platform.saveCv(values);
            onSaved();
          })
        }
      >
        {parts.map(({ name, label, help, rows, max }) => (
          <div className="field letter" key={name}>
            <label htmlFor={name}>{label}</label>
            <textarea
              id={name}
              rows={rows}
              maxLength={max}
              aria-describedby={`${name}-help`}
              value={values[name]}
              onChange={(e) => setValues({ ...values, [name]: e.target.value })}
            />
            <small id={`${name}-help`}>{help}</small>
          </div>
        ))}
        <Alert>{problem}</Alert>
        <div className="actions">
          <button disabled={busy || !values.headline.trim()}>Save</button>
        </div>
      </Form>
    </>
  );
}

const loadApplications = async () => {
  const [items, applications] = await Promise.all([platform.opportunities(), platform.applications()]);
  return { items, applications };
};
const statuses: Record<ApplicationStatus, string> = { applied: "Applied", interview: "Interview or test", selected: "Selected", closed: "Closed" };

export function Applications() {
  const loaded = useLoad(loadApplications);
  const { busy, problem, run } = useAction();
  const change = (id: string, status: ApplicationStatus | null) =>
    run(async () => {
      await platform.setApplication(id, status);
      loaded.reload();
    });
  return (
    <>
      <h1>My applications</h1>
      <Alert>{problem}</Alert>
      <Loaded from={loaded}>
        {({ items, applications }) =>
          applications.length === 0 ? (
            <p>
              Nothing here yet. <a href="#/career/openings">See what is open</a>
            </p>
          ) : (
            <ul className="links">
              {applications.map(({ opportunityId, status, on, sentByEduNest }) => {
                const opening = items.find((o) => o.id === opportunityId);
                return (
                  <li key={opportunityId}>
                    <h2>{opening?.title ?? "No longer listed"}</h2>
                    {opening && <p>{opening.organisation}</p>}
                    <p>
                      Applied on <time dateTime={on}>{showDate(on)}</time>
                      {sentByEduNest && ". EduNest sent it by email"}
                    </p>
                    <label>
                      Status
                      <select value={status} disabled={busy} onChange={(e) => change(opportunityId, e.target.value as ApplicationStatus)}>
                        {Object.entries(statuses).map(([value, text]) => (
                          <option key={value} value={value}>
                            {text}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="actions">
                      {opening && (
                        <a href={opening.url} target="_blank" rel="noreferrer">
                          Open official site
                        </a>
                      )}
                      <button className="quiet" disabled={busy} onClick={() => change(opportunityId, null)}>
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        }
      </Loaded>
    </>
  );
}

import { useState } from "react";
import { showDate } from "../format";
import { platform } from "../platform";
import type { Opportunity } from "../platform/types";
import { Alert, Loaded, Pills, useAction } from "../ui";
import { useLoad } from "../useLoad";
import { ReportLink } from "./links";

const loadOpportunities = async () => {
  const [items, saved] = await Promise.all([platform.opportunities(), platform.savedOpportunities()]);
  return { items, saved };
};
const kinds = [
  ["all", "All"],
  ["scholarship", "Scholarships"],
  ["internship", "Internships"],
  ["job", "Jobs"],
  ["saved", "Saved"],
] as const;

export function Openings() {
  const loaded = useLoad(loadOpportunities);
  const [kind, setKind] = useState<(typeof kinds)[number][0]>("all");
  const { problem, run } = useAction();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return (
    <>
      <h1>Scholarships, internships and jobs</h1>
      <p>Never pay, and never share an OTP, password or bank details, to apply.</p>
      <Pills label="Type" options={kinds} value={kind} onChange={setKind} />
      <Alert>{problem}</Alert>
      <Loaded from={loaded}>
        {({ items, saved }) => {
          const shown = items.filter((o: Opportunity) =>
            kind === "saved" ? saved.has(o.id) : (kind === "all" || o.kind === kind) && (!o.deadline || o.deadline >= today),
          );
          if (shown.length === 0) return <p>{kind === "saved" ? "Nothing saved yet." : "Nothing here right now."}</p>;
          return (
            <ul className="links">
              {shown.map((item) => (
                <li key={item.id}>
                  <h2>{item.title}</h2>
                  <p>{item.organisation}</p>
                  <p>{item.eligibility}</p>
                  <small>
                    {item.deadline ? `Apply by ${showDate(item.deadline)}. ` : "Check the site for dates. "}
                    {item.fee && `Fee: ${item.fee}. `}
                    Checked {showDate(item.checkedOn)}
                  </small>
                  <div className="actions">
                    <a className="button" href={item.url} target="_blank" rel="noreferrer">
                      Open official site
                    </a>
                    <button
                      className="outline"
                      aria-pressed={saved.has(item.id)}
                      onClick={() =>
                        run(async () => {
                          await platform.setSaved(item.id, !saved.has(item.id));
                          loaded.reload();
                        })
                      }
                    >
                      {saved.has(item.id) ? "Saved" : "Save"}
                    </button>
                    <ReportLink kind="opportunity" id={item.id} />
                  </div>
                </li>
              ))}
            </ul>
          );
        }}
      </Loaded>
    </>
  );
}

import { useState } from "react";
import { showDate, today } from "../format";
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
  ["all", "Everything"],
  ["scholarship", "Scholarships"],
  ["internship", "Internships"],
  ["job", "Jobs"],
  ["saved", "Saved"],
] as const;

const states = ["Andhra Pradesh", "Telangana"];
const regions = [["all", "All regions"], ...states.map((s) => [s, s] as const)] as const;

/** `start` is the kind to show first, from the address. */
export function Openings({ start }: { start?: string }) {
  const loaded = useLoad(loadOpportunities);
  const [kind, setKind] = useState(() => kinds.find(([name]) => name === start)?.[0] ?? "all");
  const [region, setRegion] = useState<string>("all");
  const { problem, run } = useAction();
  const day = today();
  return (
    <>
      <h1>Scholarships, internships and jobs</h1>
      <p>Never pay, and never share an OTP, password or bank details, to apply.</p>
      <Pills label="Type" options={kinds} value={kind} onChange={setKind} />
      <Pills label="Region" options={regions} value={region} onChange={setRegion} />
      <Alert>{problem}</Alert>
      <Loaded from={loaded}>
        {({ items, saved }) => {
          const shown = items.filter((o: Opportunity) => {
            // What is open to all of India is open to a student of each state too.
            if (region !== "all" && ![region, "All India"].includes(o.region)) return false;
            if (kind === "saved") return saved.has(o.id);
            return (kind === "all" || o.kind === kind) && (!o.deadline || o.deadline >= day);
          });
          if (shown.length === 0) return <p>{kind === "saved" ? "Nothing saved yet." : "Nothing here right now."}</p>;
          return (
            <ul className="links">
              {shown.map((item) => (
                <li key={item.id}>
                  <h2>{item.title}</h2>
                  <p>
                    {item.organisation}. {item.region}
                  </p>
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

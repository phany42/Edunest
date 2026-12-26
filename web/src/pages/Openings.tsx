import { useState } from "react";
import { showDate, today } from "../format";
import { platform } from "../platform";
import type { Me, Opportunity } from "../platform/types";
import { Alert, Loaded, Pills, useAction } from "../ui";
import { useLoad } from "../useLoad";
import { AutoApply, mayAutoApply } from "./AutoApply";
import { ReportLink } from "./links";

const loadOpportunities = async () => {
  const [items, saved] = await Promise.all([platform.opportunities(), platform.savedOpportunities()]);
  return { items, saved };
};
const kinds = [
  ["all", "Everything"],
  ["scholarship", "Scholarships"],
  ["internship", "Internships"],
  ["government", "Government jobs"],
  ["job", "Other jobs"],
  ["saved", "Saved"],
] as const;

const regions = ["Andhra Pradesh", "Telangana"];
const stages = ["School", "Diploma", "Degree", "Graduate"];
type Kind = (typeof kinds)[number][0];

const kindOf = (o: Opportunity): Kind => (o.kind === "job" && o.sector === "government" ? "government" : o.kind);

/** `start` is the kind to show first, from the address. */
export function Openings({ me, start }: { me: Me; start?: string }) {
  const loaded = useLoad(loadOpportunities);
  const [kind, setKind] = useState(() => kinds.find(([name]) => name === start)?.[0] ?? "all");
  const [region, setRegion] = useState("");
  const [stage, setStage] = useState("");
  const { problem, run } = useAction();
  const day = today();
  return (
    <>
      <h1>Scholarships, internships and jobs</h1>
      <p>Never pay, and never share an OTP, password or bank details, to apply.</p>
      <Pills label="Type" options={kinds} value={kind} onChange={setKind} />
      <div className="narrow">
        <Choice label="Region" all="All regions" options={regions} value={region} onChange={setRegion} />
        <Choice label="For" all="Everyone" options={stages} value={stage} onChange={setStage} />
      </div>
      <Alert>{problem}</Alert>
      <Loaded from={loaded}>
        {({ items, saved }) => {
          const shown = items.filter((o: Opportunity) => {
            // What is open to all of India is open to a student of each state too.
            if (region && ![region, "All India"].includes(o.region)) return false;
            if (stage && o.stages.length > 0 && !o.stages.includes(stage)) return false;
            if (kind === "saved") return saved.has(o.id);
            return (kind === "all" || kindOf(o) === kind) && (!o.deadline || o.deadline >= day);
          });
          const byEmail = kind === "internship" && mayAutoApply(me) && <AutoApply me={me} openings={items} />;
          if (shown.length === 0)
            return (
              <>
                <p>{kind === "saved" ? "Nothing saved yet." : "Nothing here right now."}</p>
                {byEmail}
              </>
            );
          return (
            <>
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
                    {item.kind !== "scholarship" && <a href={`#/career/apply/${encodeURIComponent(item.id)}`}>Prepare my application</a>}
                    <ReportLink kind="opportunity" id={item.id} />
                  </div>
                </li>
              ))}
            </ul>
            {byEmail}
            </>
          );
        }}
      </Loaded>
    </>
  );
}

function Choice(props: { label: string; all: string; options: string[]; value: string; onChange: (value: string) => void }) {
  return (
    <label>
      {props.label}
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        <option value="">{props.all}</option>
        {props.options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

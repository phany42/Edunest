import { useState } from "react";
import { Nest } from "../art";
import { count, duration, firstName } from "../format";
import { phone } from "../phone";
import { platform } from "../platform";
import type { Child, DayReport, Me, Report } from "../platform/types";
import { Alert, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";
import { Account } from "./Account";
import { ReportView } from "./ReportView";

const loadChildren = () => platform.children();

/** The parents' own portal. It shows reports and nothing else. */
export function ParentPortal({ me, onSignedOut }: { me: Me; onSignedOut: () => Promise<void> }) {
  const loaded = useLoad(loadChildren);
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className="parent">
      <header>
        <span className="brand">
          <Nest />
          EduNest for parents
        </span>
        {me.name && <span>{me.name}</span>}
      </header>
      <main>
        <Loaded from={loaded}>
          {(children: Child[]) => {
            const child = children.find((c) => c.id === chosen) ?? children[0];
            if (!child) {
              return (
                <>
                  <h1>No student is registered with this number</h1>
                  <p>Ask your child to check the parent's mobile number they entered, or sign in with another number.</p>
                </>
              );
            }
            return (
              <>
                {children.length > 1 && (
                  <div className="pills" role="group" aria-label="Child">
                    {children.map((c) => (
                      <button key={c.id} aria-pressed={c.id === child.id} onClick={() => setChosen(c.id)}>
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
                {child.report ? <ChildReport child={child} report={child.report} /> : <Approve child={child} onApproved={loaded.reload} />}
              </>
            );
          }}
        </Loaded>
        <Account onSignedOut={onSignedOut} />
      </main>
    </div>
  );
}

function Approve({ child, onApproved }: { child: Child; onApproved: () => void }) {
  const { busy, problem, run } = useAction();
  return (
    <>
      <h1>Is {child.name} your child?</h1>
      <p>
        {child.name} registered with your number. If you approve, you can see a report of each day and week. EduNest keeps your child's name, email, class,
        study time and quiz scores, and your name and number. You can ask for all of it to be deleted at any time.
      </p>
      <Alert>{problem}</Alert>
      <div className="actions">
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              await platform.approveChild(child.id);
              onApproved();
            })
          }
        >
          Yes, approve and see the report
        </button>
      </div>
    </>
  );
}

/** Today in one sentence, for the top of the page and for sharing. */
function todayInWords(name: string, { studiedMs, lessons }: DayReport): string {
  const finished = lessons.length > 0 && `finished ${count(lessons.length, "lesson")}`;
  if (studiedMs === 0) return finished ? `${name} ${finished} today` : `${name} has not studied on EduNest today`;
  return `${name} studied for ${duration(studiedMs)} today${finished ? ` and ${finished}` : ""}`;
}

/** The week in one sentence, for the top of the page and for sharing. */
function inWords(name: string, report: Report): string {
  const days = report.days.filter((d) => d.studiedMs > 0).length;
  if (days === 0 && report.lessonsThisWeek > 0) return `${name} finished ${count(report.lessonsThisWeek, "lesson")} this week`;
  if (days === 0) return `${name} has not studied on EduNest in the last 7 days`;
  return `${name} studied for ${duration(report.studiedMs)} on ${count(days, "day")} this week`;
}

function ChildReport({ child, report }: { child: Child; report: Report }) {
  const [shared, setShared] = useState("");
  const name = firstName(child.name);
  const headline = todayInWords(name, report.today);
  const week = inWords(name, report);
  const weak = report.quizzes.find((q) => q.score * 2 < q.total);
  const strong = report.quizzes.find((q) => q.score === q.total);

  async function share() {
    const text = [
      `${headline}.`,
      `${week}.`,
      `Lessons finished this week: ${report.lessonsThisWeek}.`,
      report.quizPercent !== null && `Quiz answers right: ${report.quizPercent}%.`,
      report.subjects.length > 0 && `Subjects: ${report.subjects.map((s) => `${s.subject} ${duration(s.studiedMs)}`).join(", ")}.`,
      "From EduNest",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      if (phone) phone.share(text);
      else if (navigator.share) await navigator.share({ title: `${name}'s week on EduNest`, text });
      else {
        await navigator.clipboard.writeText(text);
        setShared("Copied. Paste it into WhatsApp or a message.");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setShared("Could not share it from this browser.");
    }
  }

  return (
    <>
      <div>
        <h1>{headline}</h1>
        <p>{week}.</p>
      </div>
      {weak ? (
        <p>
          {name} found “{weak.lesson}” in {weak.subject} hard. It could help to go through that lesson together.
        </p>
      ) : (
        strong && (
          <p>
            {name} got every question right in “{strong.lesson}”.
          </p>
        )
      )}
      <div className="actions no-print">
        <button onClick={share}>Share this report</button>
        {!phone && (
          <button className="outline" onClick={() => print()}>
            Print or save as PDF
          </button>
        )}
        <span role="status">{shared}</span>
      </div>
      <ReportView report={report} />
    </>
  );
}

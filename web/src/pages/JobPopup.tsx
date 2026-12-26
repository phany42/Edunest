import { useEffect, useRef, useState } from "react";
import { newGovernmentJobs } from "../career/jobs";
import { showDate, today } from "../format";
import { platform } from "../platform";
import type { Opportunity } from "../platform/types";

const KEY = "edunest.jobs.v1";
type Seen = { day: string; jobs: string[] };

const weekBefore = (day: string) => new Date(Date.parse(day) - 7 * 86_400_000).toISOString().slice(0, 10);

/** New government jobs, at most once a day. A student who has only just arrived sees EduNest first and jobs from the next day. */
export function JobPopup() {
  const [jobs, setJobs] = useState<Opportunity[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const day = today();
    const seen: Seen | null = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const keep = (value: Seen) => localStorage.setItem(KEY, JSON.stringify(value));
    if (!seen) return keep({ day, jobs: [] });
    if (seen.day === day) return;
    let current = true;
    platform.opportunities().then(
      (items) => {
        if (!current) return;
        // Going back a week, and leaving out what was shown, finds a job that was added later the same day.
        const recent = newGovernmentJobs(items, weekBefore(seen.day), day);
        const found = recent.filter((job) => !seen.jobs.includes(job.id));
        keep({ day, jobs: recent.map((job) => job.id) });
        setJobs(found);
      },
      () => undefined, // Without internet it comes another time.
    );
    return () => {
      current = false;
    };
  }, []);
  useEffect(() => {
    if (jobs.length > 0) dialog.current?.showModal();
  }, [jobs]);

  if (jobs.length === 0) return null;
  return (
    <dialog ref={dialog} className="jobs" aria-labelledby="new-jobs" onClose={() => setJobs([])}>
      <h2 id="new-jobs">New government jobs</h2>
      <ul>
        {jobs.slice(0, 5).map((job) => (
          <li key={job.id}>
            <strong>{job.title}</strong>
            <span>
              {job.organisation}. {job.deadline ? `Apply by ${showDate(job.deadline)}` : "Check the site for dates"}
            </span>
          </li>
        ))}
      </ul>
      <div className="actions">
        <a className="button" href="#/career/openings/government">
          See government jobs
        </a>
        <button className="quiet" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
    </dialog>
  );
}

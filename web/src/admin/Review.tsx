import { useState } from "react";
import { Failed } from "./Content";
import { rows, server, showTime } from "./server";
import { useLoad } from "../useLoad";

type Linked = { title: string; url: string | null } | null;
type Report = { id: string; reason: string; created_at: string; resources: Linked; opportunities: Linked };
type Change = {
  id: number;
  action: string;
  table_name: string;
  details: { title?: string; name?: string } | null;
  created_at: string;
  profiles: { full_name: string } | null;
};

const loadReports = () =>
  rows<Report[]>(
    server()
      .from("content_reports")
      .select("id, reason, created_at, resources(title, url), opportunities(title, url)")
      .eq("resolved", false)
      .order("created_at"),
  );

export function Reports() {
  const { value, problem, reload } = useLoad(loadReports);
  const [failed, setFailed] = useState("");
  if (problem) return <Failed problem={problem} onRetry={reload} />;
  if (!value) return <p>Loading</p>;

  async function resolve(id: string) {
    setFailed("");
    try {
      await rows(server().from("content_reports").update({ resolved: true }).eq("id", id).select("id").single());
      reload();
    } catch (error) {
      setFailed((error as Error).message);
    }
  }

  return (
    <>
      {failed && <p role="alert">{failed}</p>}
      {value.length === 0 && <p>No open reports. Problems that students report show up here.</p>}
      <ul className="list">
        {value.map((report) => {
          const about = report.resources ?? report.opportunities;
          return (
            <li key={report.id}>
              <div>
                <h2>{report.reason}</h2>
                <p>
                  {about?.title}, {showTime(report.created_at)}
                </p>
              </div>
              {about?.url && (
                <a href={about.url} target="_blank" rel="noreferrer">
                  Open link
                </a>
              )}
              <button className="quiet" onClick={() => resolve(report.id)}>
                Mark as fixed
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const loadLog = () =>
  rows<Change[]>(
    server()
      .from("admin_audit_logs")
      .select("id, action, table_name, details, created_at, profiles(full_name)")
      .order("id", { ascending: false })
      .limit(200),
  );

const actions: Record<string, string> = {
  INSERT: "Added",
  UPDATE: "Changed",
  DELETE: "Deleted",
  "CHANGE PARENT PHONE": "Changed a parent's number",
};
const tables: Record<string, string> = {
  courses: "Courses",
  lessons: "Lessons",
  resources: "Study library",
  opportunities: "Opportunities",
  subjects: "Subjects",
  content_reports: "Problem reports",
  students: "Students",
};

export function AuditLog() {
  const { value, problem, reload } = useLoad(loadLog);
  if (problem) return <Failed problem={problem} onRetry={reload} />;
  if (!value) return <p>Loading</p>;
  if (value.length === 0) return <p>No changes yet. Everything admins change is listed here.</p>;
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>Admin</th>
            <th>What</th>
            <th>Where</th>
            <th>Item</th>
          </tr>
        </thead>
        <tbody>
          {value.map((change) => (
            <tr key={change.id}>
              <td>{showTime(change.created_at)}</td>
              <td>{change.profiles?.full_name ?? "Deleted account"}</td>
              <td>{actions[change.action] ?? change.action}</td>
              <td>{tables[change.table_name] ?? change.table_name}</td>
              <td>{change.details?.title ?? change.details?.name ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

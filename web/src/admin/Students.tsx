import { type FormEvent, useEffect, useRef, useState } from "react";
import { Failed } from "./Content";
import { rows, server, showDate } from "./server";
import { useLoad } from "../useLoad";

type Student = {
  id: string;
  user_code: string;
  parent_name: string;
  parent_phone: string;
  class_level: string | null;
  board: string | null;
  profiles: { full_name: string; created_at: string };
};

const PAGE = 200;

const load = () =>
  rows<Student[]>(
    server()
      .from("students")
      // Named, because parents also link these two tables.
      .select("id, user_code, parent_name, parent_phone, class_level, board, profiles!students_id_fkey!inner(full_name, created_at)")
      .order("user_code")
      .limit(1000),
  );

/** 919876543210 as 98765 43210. */
const showPhone = (phone: string) => `${phone.slice(2, 7)} ${phone.slice(7)}`;

export function Students() {
  const { value, problem, reload } = useLoad(load);
  const [search, setSearch] = useState("");
  const [changing, setChanging] = useState<Student | null>(null);

  if (problem) return <Failed problem={problem} onRetry={reload} />;
  if (!value) return <p>Loading</p>;

  const wanted = search.toLowerCase().replace(/\s/g, "");
  const found = value.filter((s) =>
    [s.profiles.full_name, s.user_code, s.parent_phone, s.parent_name].some((text) => text.toLowerCase().replace(/\s/g, "").includes(wanted)),
  );
  return (
    <>
      <div className="bar">
        <label>
          Search by name, user ID or parent's number
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>
      {found.length === 0 ? (
        <p>{search ? "No student matches that." : "No student has registered yet."}</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>User ID</th>
                <th>Parent</th>
                <th>Parent's number</th>
                <th>Joined</th>
                <th>
                  <span className="hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {found.slice(0, PAGE).map((s) => (
                <tr key={s.id}>
                  <td>{s.profiles.full_name}</td>
                  <td>{s.user_code}</td>
                  <td>{s.parent_name}</td>
                  <td>{showPhone(s.parent_phone)}</td>
                  <td>{showDate(s.profiles.created_at)}</td>
                  <td>
                    <button className="quiet" onClick={() => setChanging(s)} aria-label={`Change number for ${s.profiles.full_name}`}>
                      Change number
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {found.length > PAGE && <p>Showing the first {PAGE}. Search to find the others.</p>}
      {changing && (
        <PhoneDialog
          student={changing}
          onClose={() => setChanging(null)}
          onSaved={() => {
            setChanging(null);
            reload();
          }}
        />
      )}
    </>
  );
}

function PhoneDialog({ student, onClose, onSaved }: { student: Student; onClose: () => void; onSaved: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => dialog.current?.showModal(), []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = String(new FormData(event.currentTarget).get("phone")).replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setProblem("Enter a 10-digit mobile number.");
      return;
    }
    setBusy(true);
    try {
      await rows(server().rpc("admin_change_parent_phone", { student: student.id, new_phone: `91${digits}` }));
      onSaved();
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="phone-title">
      <form onSubmit={save}>
        <h2 id="phone-title">Change the parent's number for {student.profiles.full_name}</h2>
        <p>
          Check with the family first. The old number loses access at once, and the parent has to approve the account again with the new one.
        </p>
        <div className="field">
          <label htmlFor="phone">New mobile number</label>
          <input id="phone" name="phone" type="tel" required />
        </div>
        {problem && <p role="alert">{problem}</p>}
        <div className="actions">
          <button disabled={busy}>Change number</button>
          <button type="button" className="quiet" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}

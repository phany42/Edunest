import { useState } from "react";
import { phone } from "../phone";
import { platform } from "../platform";
import type { Me } from "../platform/types";
import { Alert, useAction } from "../ui";
import { levels } from "./SignIn";

type Props = { me: Me; onSignedOut: () => Promise<void>; onChanged?: () => Promise<void> };

export function Account({ me, onSignedOut, onChanged }: Props) {
  const [deleting, setDeleting] = useState(false);
  const { busy, problem, run } = useAction();
  const leave = (how: () => Promise<void>) =>
    run(async () => {
      await how();
      await onSignedOut();
    });
  return (
    <section className="account no-print">
      <h2>Your account</h2>
      {me.userCode && (
        <p>
          User ID: <strong>{me.userCode}</strong>
        </p>
      )}
      {onChanged && (
        <div className="field">
          <label htmlFor="my-level">Class</label>
          <select
            id="my-level"
            value={me.level ?? ""}
            disabled={busy}
            onChange={(e) =>
              run(async () => {
                await platform.setLevel(e.target.value);
                await onChanged();
              })
            }
          >
            {!me.level && <option value="">Choose</option>}
            {levels.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </div>
      )}
      <Alert>{problem}</Alert>
      <div className="actions">
        {phone && me.role === "student" && (
          <button className="outline" onClick={() => phone!.chooseApps()}>
            Choose which apps lock
          </button>
        )}
        <button className="outline" disabled={busy} onClick={() => leave(() => platform.signOut())}>
          Sign out
        </button>
        {deleting ? (
          <button className="danger" disabled={busy} onClick={() => leave(() => platform.deleteAccount())}>
            Delete everything for good
          </button>
        ) : (
          <button className="quiet danger" onClick={() => setDeleting(true)}>
            Delete account
          </button>
        )}
      </div>
    </section>
  );
}

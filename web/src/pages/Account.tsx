import { useState } from "react";
import { platform } from "../platform";
import { Alert, useAction } from "../ui";

export function Account({ onSignedOut }: { onSignedOut: () => Promise<void> }) {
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
      <Alert>{problem}</Alert>
      <div className="actions">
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

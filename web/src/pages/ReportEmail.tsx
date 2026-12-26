import { useState } from "react";
import { platform } from "../platform";
import { Alert, Form, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";

const load = async () => ({ saved: await platform.reportEmail() });

export function ReportEmail() {
  const loaded = useLoad(load);
  const [email, setEmail] = useState("");
  const { busy, problem, run } = useAction();
  const save = (to: string | null) =>
    run(async () => {
      await platform.setReportEmail(to);
      setEmail("");
      loaded.reload();
    });
  return (
    <section className="no-print" aria-labelledby="report-email">
      <h2 id="report-email">The day's report by email</h2>
      <Loaded from={loaded}>
        {({ saved }) =>
          saved ? (
            <>
              <p>
                Every evening at 8:30 the report goes to <strong>{saved}</strong>.
                {platform.practice && " In this practice version nothing is really sent."}
              </p>
              <button className="outline" disabled={busy} onClick={() => save(null)}>
                Stop the emails
              </button>
            </>
          ) : (
            <Form onSubmit={() => save(email.trim())}>
              <div className="field">
                <label htmlFor="report-to">Your email address</label>
                <input id="report-to" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
                <small>Check it twice. The report says how your child studied.</small>
              </div>
              <div className="actions">
                <button disabled={busy || !email.trim()}>Send me the report</button>
              </div>
            </Form>
          )
        }
      </Loaded>
      <Alert>{problem}</Alert>
    </section>
  );
}

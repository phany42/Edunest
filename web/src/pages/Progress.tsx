import { useCallback, useState } from "react";
import { duration } from "../format";
import { platform } from "../platform";
import type { LeaderboardRow, Me, Report } from "../platform/types";
import { Alert, Field, Form, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";
import { ReportView } from "./ReportView";

const loadLeaderboard = () => platform.leaderboard();

const loadReport = () => platform.report();

export function Progress({ me, onChanged }: { me: Me; onChanged: () => Promise<void> }) {
  const report = useLoad(loadReport);
  return (
    <>
      <h1>Your progress</h1>
      <p>Your parent sees this same report once they have approved your account. Your notes stay private.</p>
      <Loaded from={report}>{(value: Report) => <ReportView report={value} />}</Loaded>
      <Leaderboard me={me} onChanged={onChanged} />
    </>
  );
}

function Leaderboard({ me, onChanged }: { me: Me; onChanged: () => Promise<void> }) {
  const loaded = useLoad(loadLeaderboard);
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const { busy, problem, run } = useAction();
  const save = useCallback(
    (newName: string) =>
      run(async () => {
        await platform.setLeaderboardName(newName);
        setJoining(false);
        await onChanged();
        loaded.reload();
      }),
    [run, onChanged, loaded],
  );
  return (
    <section>
      <h2>Leaderboard</h2>
      <p>Real study time in the last 7 days. You choose whether to join.</p>
      <Loaded from={loaded}>
        {(rows: LeaderboardRow[]) =>
          rows.length ? (
            <ol className="places">
              {rows.map((row) => (
                <li key={`${row.place}-${row.name}`} className={row.isMe ? "me" : undefined}>
                  <b>{row.place}</b>
                  <span>
                    {row.name}
                    {row.isMe && " (you)"}
                  </span>
                  <span>{duration(row.studiedMs)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p>Nobody is on the leaderboard this week.</p>
          )
        }
      </Loaded>
      <Alert>{problem}</Alert>
      {me.onLeaderboard ? (
        <button className="outline" disabled={busy} onClick={() => save("")}>
          Leave the leaderboard
        </button>
      ) : joining ? (
        <Form onSubmit={() => save(name)}>
          <Field label="Name to show" help="Everyone can see it, so do not use your real name." maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
          <button disabled={busy || name.trim().length < 2}>Join the leaderboard</button>
        </Form>
      ) : (
        <button className="outline" onClick={() => setJoining(true)}>
          Join the leaderboard
        </button>
      )}
    </section>
  );
}

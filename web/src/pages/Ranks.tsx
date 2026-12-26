import { useState } from "react";
import { platform } from "../platform";
import type { Course, Me, RankRow } from "../platform/types";
import { Alert, Field, Form, Loaded, Pills, useAction } from "../ui";
import { useLoad } from "../useLoad";

type Props = { me: Me; courses: Course[]; onChanged: () => Promise<void> };

/** This week's points in the student's class, for all subjects or one. */
export function Ranks({ me, courses, onChanged }: Props) {
  const [subject, setSubject] = useState("all");
  const subjects = [...new Set(courses.map((c) => c.subject))];
  if (!me.level) {
    return (
      <>
        <h1>Ranks</h1>
        <p>
          <a href="#/home">Choose your class</a> first. Ranks compare students of the same class.
        </p>
      </>
    );
  }
  return (
    <>
      <h1>Ranks in {me.level}</h1>
      <p>
        Points of the last 7 days. A question gives 10 and a word 5, once a week, if your first answer that day was right.
      </p>
      <Pills label="Subject" options={[["all", "All subjects"], ...subjects.map((s) => [s, s] as const)]} value={subject} onChange={setSubject} />
      {/* The key loads the list again after the nickname changed. */}
      <Table key={`${subject} ${me.onLeaderboard}`} subject={subject === "all" ? null : subject} />
      <Nickname me={me} onChanged={onChanged} />
    </>
  );
}

function Table({ subject }: { subject: string | null }) {
  const [load] = useState(() => () => platform.ranks(subject));
  const loaded = useLoad(load);
  return (
    <Loaded from={loaded}>
      {(rows: RankRow[]) =>
        rows.length ? (
          <ol className="places">
            {rows.map((row, i) => (
              <li key={i} className={row.isMe ? "me" : undefined}>
                <b>{row.place}</b>
                <span>{row.name ? `${row.name}${row.isMe ? " (you)" : ""}` : "You"}</span>
                <span>{row.points} points</span>
              </li>
            ))}
          </ol>
        ) : (
          <p>
            Nobody to show here this week. <a href="#/play">Play a round</a> to get the first points.
          </p>
        )
      }
    </Loaded>
  );
}

function Nickname({ me, onChanged }: { me: Me; onChanged: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const { busy, problem, run } = useAction();
  const save = (newName: string) =>
    run(async () => {
      await platform.setLeaderboardName(newName);
      setJoining(false);
      await onChanged();
    });
  return (
    <section>
      <p>{me.onLeaderboard ? "Your class sees your nickname, never your real name." : "Only you see your place. Join with a nickname to show it to your class."}</p>
      <Alert>{problem}</Alert>
      {me.onLeaderboard ? (
        <button className="outline" disabled={busy} onClick={() => save("")}>
          Stop showing my nickname
        </button>
      ) : joining ? (
        <Form onSubmit={() => save(name)}>
          <Field label="Nickname" help="Everyone can see it, so do not use your real name." maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
          <button disabled={busy || name.trim().length < 2}>Join</button>
        </Form>
      ) : (
        <button className="outline" onClick={() => setJoining(true)}>
          Join with a nickname
        </button>
      )}
    </section>
  );
}

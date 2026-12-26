import { useState } from "react";
import { platform } from "../platform";
import { Alert, useAction } from "../ui";

const reasons = ["The link does not work", "The information is wrong", "It is unsafe or asks for money"];

/** Lets a student tell the admins about a bad link. */
export function ReportLink({ kind, id }: { kind: "library" | "opportunity"; id: string }) {
  const [state, setState] = useState<"closed" | "open" | "sent">("closed");
  const { busy, problem, run } = useAction();
  if (state === "sent") return <span role="status">Thanks. An admin will check it.</span>;
  if (state === "closed") {
    return (
      <button className="quiet" onClick={() => setState("open")}>
        Report a problem
      </button>
    );
  }
  return (
    <div className="pills">
      {reasons.map((reason) => (
        <button
          key={reason}
          disabled={busy}
          onClick={() =>
            run(async () => {
              await platform.reportLink(kind, id, reason);
              setState("sent");
            })
          }
        >
          {reason}
        </button>
      ))}
      <button className="quiet" onClick={() => setState("closed")}>
        Cancel
      </button>
      <Alert>{problem}</Alert>
    </div>
  );
}

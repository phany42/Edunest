import { phone } from "../phone";
import { platform } from "../platform";
import type { Me } from "../platform/types";
import { ReminderSwitch } from "../ReminderSwitch";
import { Alert, useAction } from "../ui";
import { UnlockSwitch } from "../Unlock";
import { Account } from "./Account";
import { levels } from "./SignIn";

type Props = { me: Me; onSignedOut: () => Promise<void>; onChanged: () => Promise<void> };

export function Profile({ me, onSignedOut, onChanged }: Props) {
  const { busy, problem, run } = useAction();
  return (
    <>
      <div>
        <h1>{me.name}</h1>
        <p>
          User ID: <strong>{me.userCode}</strong>
        </p>
      </div>
      <div className="field short">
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
        <Alert>{problem}</Alert>
      </div>
      {phone && (
        <section>
          <h2>Study time on this phone</h2>
          <div className="actions">
            <button className="outline" onClick={() => phone!.chooseCallers()}>
              Who can call while I study
            </button>
            <button className="outline" onClick={() => phone!.chooseApps()}>
              Apps I may use while studying
            </button>
          </div>
          <UnlockSwitch />
          <ReminderSwitch />
        </section>
      )}
      <Account onSignedOut={onSignedOut} />
    </>
  );
}

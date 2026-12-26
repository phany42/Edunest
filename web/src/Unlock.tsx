import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Nest } from "./art";
import { phone } from "./phone";

const KEY = "edunest.unlock.v1";
const AWAY_MS = 5 * 60_000;

/** Whether this phone asks for a face, fingerprint or PIN. EduNest only hears yes or no, never what was scanned. */
export const unlockIsOn = () => canUnlock() && localStorage.getItem(KEY) === "on";
export const canUnlock = () => phone?.canUnlock() ?? false;

export function setUnlock(on: boolean) {
  if (on) localStorage.setItem(KEY, "on");
  else localStorage.removeItem(KEY);
}

/** Resolves to true at once when nothing has to be checked. */
export function askPhone(): Promise<boolean> {
  if (!unlockIsOn()) return Promise.resolve(true);
  return new Promise((resolve) => {
    addEventListener("phoneunlock", (event) => resolve((event as CustomEvent<string>).detail === "yes"), { once: true });
    phone!.askUnlock();
  });
}

type Props = {
  /** False right after signing in, because the password has just proved who it is. */
  asksFirst: boolean;
  /** While this is true, coming back to EduNest does not ask again. */
  busy?: () => boolean;
  onSignOut: () => void;
  children: ReactNode;
};

export function UnlockGate({ asksFirst, busy, onSignOut, children }: Props) {
  const [state, setState] = useState<"open" | "asking" | "refused">(() => (asksFirst && unlockIsOn() ? "asking" : "open"));
  const asked = useRef(false);
  const ask = useCallback(async () => {
    if (asked.current) return;
    asked.current = true;
    setState("asking");
    const yes = await askPhone();
    asked.current = false;
    setState(yes ? "open" : "refused");
  }, []);

  useEffect(() => {
    if (state === "asking") void ask();
  }, [state, ask]);
  useEffect(() => {
    let left = 0;
    const onVisibility = () => {
      if (document.hidden) left = Date.now();
      else if (left && Date.now() - left > AWAY_MS && unlockIsOn() && !busy?.()) void ask();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [ask, busy]);

  if (state === "open") return children;
  return (
    <div className="room leaving">
      <main>
        <Nest size={120} />
        <h1>Unlock EduNest</h1>
        <p>Use your face, fingerprint or phone PIN.</p>
        {state === "refused" && (
          <div className="actions">
            <button onClick={ask}>Try again</button>
            <button className="outline" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export function UnlockSwitch() {
  const [on, setOn] = useState(unlockIsOn);
  if (!canUnlock()) return null;
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => {
          setUnlock(e.target.checked);
          setOn(e.target.checked);
        }}
      />
      Open EduNest with your face, fingerprint or phone PIN
    </label>
  );
}

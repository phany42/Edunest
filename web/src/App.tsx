import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Landing } from "./pages/Landing";
import { ParentPortal } from "./pages/Parent";
import { ParentSignIn, Register, StudentSignIn } from "./pages/SignIn";
import { StudentPortal } from "./pages/Student";
import { platform, practice } from "./platform";
import { type Me, Problem } from "./platform/types";
import { go, useRoute } from "./route";
import { isStudying } from "./study/times";
import { UnlockGate } from "./Unlock";

const AdminPortal = lazy(() => import("./admin/AdminPortal").then((m) => ({ default: m.AdminPortal })));

export function App() {
  const [page] = useRoute();
  const [me, setMe] = useState<Me | null | "loading">("loading");
  const [problem, setProblem] = useState("");

  // True only when somebody was still signed in as EduNest opened.
  const [wasSignedIn, setWasSignedIn] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    try {
      const found = await platform.me();
      setMe(found);
      setWasSignedIn((old) => (found ? (old ?? true) : false));
      setProblem("");
    } catch (error) {
      setProblem(error instanceof Problem ? error.message : "EduNest could not open. Try again in a few minutes.");
    }
  }, []);
  useEffect(() => void load(), [load]);

  const signedOut = useCallback(async () => {
    await load();
    go("", true);
  }, [load]);

  if (page === "admin") {
    return (
      <Suspense fallback={<p className="loading">Loading</p>}>
        <AdminPortal />
      </Suspense>
    );
  }
  if (problem) {
    return (
      <div className="missing" role="alert">
        <h1>{problem}</h1>
        <button onClick={load}>Try again</button>
      </div>
    );
  }
  if (me === "loading") return <p className="loading">Loading</p>;

  if (!me) {
    if (page === "register") return <Register onEntered={load} />;
    if (page === "parent") return <ParentSignIn onEntered={load} />;
    // Someone who follows a link to a course signs in first and then lands on that course.
    if (page !== "") return <StudentSignIn onEntered={load} />;
    return <Landing onEntered={load} />;
  }
  if (me.role === "admin") return <AdminHint onSignedOut={signedOut} />;
  return (
    <UnlockGate asksFirst={wasSignedIn === true} busy={isStudying} onSignOut={() => void platform.signOut().then(signedOut)}>
      {practice && page !== "learn" && (
        <p className="practice no-print">Practice version with sample content. Everything stays on this device.</p>
      )}
      {me.role === "parent" ? (
        <ParentPortal me={me} onSignedOut={signedOut} />
      ) : (
        <StudentPortal me={me} onSignedOut={signedOut} onChanged={load} />
      )}
    </UnlockGate>
  );
}

function AdminHint({ onSignedOut }: { onSignedOut: () => Promise<void> }) {
  return (
    <div className="missing">
      <h1>You are signed in as an admin</h1>
      <p>
        <a href="#/admin">Open the admin website</a>
      </p>
      <button className="outline" onClick={() => platform.signOut().then(onSignedOut)}>
        Sign out
      </button>
    </div>
  );
}

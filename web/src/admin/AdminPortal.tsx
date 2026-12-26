import { type FormEvent, useEffect, useState } from "react";
import { Content } from "./Content";
import { Courses } from "./Courses";
import { AuditLog, Reports } from "./Review";
import { collegeEditor, opportunityEditor, resourceEditor } from "./editors";
import { supabase } from "../supabase";
import { useRoute } from "../route";
import { server } from "./server";
import { Students } from "./Students";

type Access = "checking" | "signed-out" | "not-admin" | "admin" | "failed";

const pages = {
  courses: "Courses",
  library: "Study library",
  opportunities: "Opportunities",
  colleges: "Colleges",
  students: "Students",
  reports: "Problem reports",
  log: "Change log",
} as const;
type Page = keyof typeof pages;

/** The website for admins, at #/admin. */
export function AdminPortal() {
  const [access, setAccess] = useState<Access>("checking");
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      if (!session) setAccess("signed-out");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // The database refuses everyone but admins. This check only decides which screen to show.
  useEffect(() => {
    if (!userId) return;
    let current = true;
    setAccess("checking");
    server()
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (current) setAccess(error ? "failed" : data?.role === "admin" ? "admin" : "not-admin");
      });
    return () => {
      current = false;
    };
  }, [userId]);

  if (!supabase) return <Notice title="The admin website needs the server" body="This is the practice version. Admins can sign in here once EduNest has its own Supabase project." />;
  if (access === "checking") return <p className="center">Loading</p>;
  if (access === "signed-out") return <SignIn />;
  if (access === "failed")
    return <Notice title="No connection" body="Check your internet, then try again." action="Try again" onAction={() => location.reload()} />;
  if (access === "not-admin")
    return (
      <Notice
        title="This account is not an admin"
        body="Sign in with an admin account."
        action="Sign out"
        onAction={() => server().auth.signOut()}
      />
    );
  return <Shell />;
}

function Notice(props: { title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <main className="gate">
      <h1>{props.title}</h1>
      <p>{props.body}</p>
      {props.action && <button onClick={props.onAction}>{props.action}</button>}
    </main>
  );
}

function SignIn() {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setProblem("");
    const { error } = await server().auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setBusy(false);
    if (error)
      setProblem(
        error.code === "invalid_credentials"
          ? "That email and password do not match."
          : error.status === 429
            ? "Too many tries. Wait a few minutes."
            : "Could not sign in. Check your internet, then try again.",
      );
  }

  return (
    <main className="gate">
      <img src="./nest.svg" alt="" width="64" height="64" />
      <h1>EduNest admin</h1>
      <form onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button disabled={busy}>Sign in</button>
      </form>
    </main>
  );
}

function Shell() {
  const [, name] = useRoute();
  const page: Page = name && name in pages ? (name as Page) : "courses";

  return (
    <div className="admin">
      <nav aria-label="Main">
        <span className="brand">
          <img src="./nest.svg" alt="" width="36" height="36" />
          EduNest
        </span>
        {Object.entries(pages).map(([key, label]) => (
          <a key={key} href={`#/admin/${key}`} aria-current={key === page ? "page" : undefined}>
            {label}
          </a>
        ))}
        <button className="quiet" onClick={() => server().auth.signOut()}>
          Sign out
        </button>
      </nav>
      <main key={page}>
        <h1>{pages[page]}</h1>
        {page === "courses" && <Courses />}
        {page === "library" && <Content editor={resourceEditor} />}
        {page === "opportunities" && <Content editor={opportunityEditor} />}
        {page === "colleges" && <Content editor={collegeEditor} />}
        {page === "students" && <Students />}
        {page === "reports" && <Reports />}
        {page === "log" && <AuditLog />}
      </main>
    </div>
  );
}

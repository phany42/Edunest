import { type ReactNode, useState } from "react";
import { Nest } from "../art";
import { platform, practice } from "../platform";
import { mobileNumber } from "../platform/types";
import { go } from "../route";
import { Alert, Field, Form, useAction } from "../ui";
import { UnlockSwitch } from "../Unlock";

export const levels = [
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
  "Intermediate 1st year",
  "Intermediate 2nd year",
  "College",
  "Job exams",
];

type Entered = { onEntered: () => Promise<void> };

function Gate({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="gate-page">
      <a className="brand" href="#/">
        <Nest />
        EduNest
      </a>
      <main>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
        {children}
      </main>
    </div>
  );
}

export function StudentSignIn({ onEntered }: Entered) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const { busy, problem, run } = useAction();
  return (
    <Gate title="Student sign in">
      <Form
        onSubmit={() =>
          run(async () => {
            await platform.signInStudent(login, password);
            await onEntered();
          })
        }
      >
        <Field
          label="User ID"
          help="It starts with EN. Forgot it? Use your email instead."
          autoComplete="username"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Alert>{problem}</Alert>
        <button disabled={busy || !login.trim() || !password}>Sign in</button>
      </Form>
      <p>
        New here? <a href="#/register">Create a student account</a>
      </p>
    </Gate>
  );
}

export function ParentSignIn({ onEntered }: Entered) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const { busy, problem, run } = useAction();

  function send() {
    const number = mobileNumber(phone);
    setChecked(true);
    if (!number) return;
    void run(async () => {
      await platform.sendParentCode(number);
      setSentTo(number);
    });
  }

  if (!sentTo) {
    return (
      <Gate title="Parent portal" intro="Use the mobile number your child entered when they registered.">
        <Form onSubmit={send}>
          <Field
            label="Mobile number"
            type="tel"
            autoComplete="tel"
            error={checked && !mobileNumber(phone) ? "Enter a 10-digit mobile number" : undefined}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Alert>{problem}</Alert>
          <button disabled={busy}>Send code</button>
        </Form>
      </Gate>
    );
  }
  return (
    <Gate
      title="Enter the code"
      intro={practice ? "The practice version sends no SMS. The code is always 123456." : `We sent it by SMS to ${sentTo.slice(2)}.`}
    >
      <Form
        onSubmit={() =>
          run(async () => {
            await platform.signInParent(sentTo, code);
            await onEntered();
          })
        }
      >
        <Field
          label="Code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
        <Alert>{problem}</Alert>
        <button disabled={busy || code.length !== 6}>Sign in</button>
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setSentTo(null);
            setCode("");
          }}
        >
          Use another number
        </button>
      </Form>
    </Gate>
  );
}

export function Register({ onEntered }: Entered) {
  const [form, setForm] = useState({ fullName: "", email: "", parentName: "", parentPhone: "", password: "", level: "" });
  const [agreed, setAgreed] = useState(false);
  const [checked, setChecked] = useState(false);
  const [userCode, setUserCode] = useState<string | null>(null);
  const { busy, problem, run } = useAction();

  const phone = mobileNumber(form.parentPhone);
  const errors = {
    fullName: form.fullName.trim().length < 2 && "Enter your full name",
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && "Enter an email address, such as asha@example.com",
    parentName: form.parentName.trim().length < 2 && "Enter your parent's name",
    parentPhone: !phone && "Enter a 10-digit mobile number",
    password: form.password.length < 8 && "Use at least 8 characters",
    level: !form.level && "Choose your class",
  };
  type Name = keyof typeof form;
  const field = (name: Name) => ({
    value: form[name],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [name]: e.target.value }),
    error: (checked && errors[name]) || undefined,
  });

  function submit() {
    setChecked(true);
    if (!phone || !agreed || Object.values(errors).some(Boolean)) return;
    void run(async () => setUserCode(await platform.register({ ...form, parentPhone: phone, parentAgreed: agreed })));
  }

  if (userCode) {
    return (
      <Gate title="Your user ID" intro="You sign in with this ID and your password. Write it down or take a screenshot.">
        <output className="user-id">{`${userCode.slice(0, 2)} ${userCode.slice(2, 6)} ${userCode.slice(6)}`}</output>
        <UnlockSwitch />
        <button
          onClick={() =>
            run(async () => {
              await onEntered();
              go("home", true);
            })
          }
        >
          Start learning
        </button>
      </Gate>
    );
  }
  return (
    <Gate title="Create a student account">
      <Form onSubmit={submit}>
        <Field label="Your full name" autoComplete="name" {...field("fullName")} />
        <Field label="Email" type="email" autoComplete="email" {...field("email")} />
        <div className="field">
          <label htmlFor="level">Class</label>
          <select id="level" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
            <option value="">Choose</option>
            {levels.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
          {checked && errors.level && <small className="bad">{errors.level}</small>}
        </div>
        <Field label="Parent's name" {...field("parentName")} />
        <Field label="Parent's mobile number" type="tel" help="Your parent signs in with this number to see your report." {...field("parentPhone")} />
        <Field label="Password" type="password" autoComplete="new-password" help="At least 8 characters" {...field("password")} />
        <label className="check">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          My parent agrees that EduNest may keep these details and my study record.
        </label>
        {checked && !agreed && <small className="bad">Ask your parent first, then tick this box</small>}
        {practice && <p className="hint">This is the practice version. Everything stays in this browser, so use a made-up password.</p>}
        <Alert>{problem}</Alert>
        <button disabled={busy}>Create account</button>
      </Form>
      <p>
        Already registered? <a href="#/student">Sign in</a>
      </p>
    </Gate>
  );
}

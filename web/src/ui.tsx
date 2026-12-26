import { type FormEvent, type InputHTMLAttributes, type ReactNode, useId, useState } from "react";
import { Problem } from "./platform/types";

/** Runs one action at a time and keeps the message when it fails. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function run(work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try {
      await work();
    } catch (error) {
      if (!(error instanceof Problem)) console.error(error);
      setProblem(error instanceof Problem ? error.message : "EduNest could not do that. Try again in a few minutes.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, problem, run };
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; help?: string; error?: string };

export function Field({ label, help, error, type, ...input }: FieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input">
        <input
          id={id}
          type={secret && shown ? "text" : type}
          aria-describedby={error || help ? `${id}-help` : undefined}
          aria-invalid={error ? true : undefined}
          {...input}
        />
        {secret && (
          <button type="button" className="quiet" onClick={() => setShown(!shown)}>
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {(error || help) && (
        <small id={`${id}-help`} className={error ? "bad" : undefined}>
          {error || help}
        </small>
      )}
    </div>
  );
}

export function Form(props: { onSubmit: () => void; children: ReactNode }) {
  function submit(event: FormEvent) {
    event.preventDefault();
    props.onSubmit();
  }
  return (
    <form noValidate onSubmit={submit}>
      {props.children}
    </form>
  );
}

export function Alert({ children }: { children: string }) {
  return children ? <p role="alert">{children}</p> : null;
}

/** Shows what loaded, or the problem with a way to try again. */
export function Loaded<T>(props: {
  from: { value: T | null; problem: string; reload: () => void };
  children: (value: T) => ReactNode;
}) {
  const { value, problem, reload } = props.from;
  if (value !== null) return props.children(value);
  if (!problem) return <p className="loading">Loading</p>;
  return (
    <div role="alert">
      <p>{problem}</p>
      <button onClick={reload}>Try again</button>
    </div>
  );
}

export function Bar({ part, label }: { part: number; label: string }) {
  return (
    <div className="progress" role="img" aria-label={label}>
      <i style={{ width: `${Math.round(part * 100)}%` }} />
    </div>
  );
}

export function Pills<T extends string>(props: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="pills" role="group" aria-label={props.label}>
      {props.options.map(([value, text]) => (
        <button key={value} aria-pressed={value === props.value} onClick={() => props.onChange(value)}>
          {text}
        </button>
      ))}
    </div>
  );
}

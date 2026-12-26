import { type FormEvent, useEffect, useRef, useState } from "react";
import type { Editor, Field, Item } from "./editors";
import { rows, server, today } from "./server";
import { useLoad } from "../useLoad";

/** The list of lessons, colleges or opportunities, with a form to add and change them. */
export function Content({ editor }: { editor: Editor }) {
  const { value, problem, reload } = useLoad(editor.load);
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [search, setSearch] = useState("");

  if (problem) return <Failed problem={problem} onRetry={reload} />;
  if (!value) return <p>Loading</p>;

  const shown = value.items.filter((item) => item.title.toLowerCase().includes(search.trim().toLowerCase()));
  const addLabel = `Add ${editor.one === "opportunity" ? "an" : "a"} ${editor.one}`;
  return (
    <>
      <div className="bar">
        <label>
          Search by title
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button onClick={() => setEditing("new")}>{addLabel}</button>
      </div>
      {shown.length === 0 && <p>{search ? "Nothing matches that title." : `Nothing here yet. ${addLabel} to start.`}</p>}
      <ul className="list">
        {shown.map((item) => (
          <li key={item.id}>
            <div>
              <h2>{item.title}</h2>
              <p>{editor.detail(item)}</p>
              {editor.warning(item) && <p className="warn">{editor.warning(item)}</p>}
            </div>
            <span className={item.published ? "state on" : "state"}>{item.published ? "Shown to students" : "Hidden"}</span>
            {item.url && (
              <a href={item.url} target="_blank" rel="noreferrer">
                Open link
              </a>
            )}
            <button className="quiet" onClick={() => setEditing(item)} aria-label={`Edit ${item.title}`}>
              Edit
            </button>
          </li>
        ))}
      </ul>
      {editing && (
        <EditDialog
          title={editing === "new" ? addLabel : `Edit ${editor.one}`}
          editor={editor}
          fields={value.fields}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}

export function Failed({ problem, onRetry }: { problem: string; onRetry: () => void }) {
  return (
    <div role="alert">
      <p>{problem}</p>
      <button onClick={onRetry}>Try again</button>
    </div>
  );
}

function startingValues(fields: Field[], item: Item | null): Record<string, string> {
  const from = item as unknown as Record<string, unknown> | null;
  return Object.fromEntries(
    fields.map((field) => {
      if (from && field.type === "list") return [field.name, (from[field.name] as string[]).join(", ")];
      if (from) return [field.name, from[field.name] == null ? "" : String(from[field.name])];
      if (field.name === "checked_on" || field.name === "published_on") return [field.name, today()];
      if (field.name === "language") return [field.name, "English"];
      if (field.name === "region") return [field.name, "All India"];
      if (field.type === "yes-no") return [field.name, "false"];
      return [field.name, field.choices?.[0].value ?? ""];
    }),
  );
}

type DialogProps = {
  title: string;
  editor: Editor;
  fields: Field[];
  item: Item | null;
  onClose: () => void;
  onSaved: () => void;
};

function EditDialog({ title, editor, fields, item, onClose, onSaved }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState(() => startingValues(fields, item));
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => dialog.current?.showModal(), []);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setProblem("");
    try {
      await work();
      onSaved();
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const optional = ["url", "body", "class_level", "board", "review_by", "deadline", "subject_id", "sector", "apply_email", "employer_agreed_on"];
    const row = Object.fromEntries(
      fields.map((field) => {
        const text = field.when && !field.when(values) ? "" : values[field.name].trim();
        if (field.type === "yes-no") return [field.name, text === "true"];
        if (field.type === "list") return [field.name, text.split(",").map((part) => part.trim()).filter(Boolean)];
        if (text === "" && optional.includes(field.name)) return [field.name, null];
        return [field.name, editor.numbers.includes(field.name) ? Number(text) : text];
      }),
    );
    const table = server().from(editor.table);
    // `select().single()` makes a change that reached no row fail instead of looking saved.
    run(() => rows(item ? table.update(row).eq("id", item.id).select("id").single() : table.insert(row).select("id").single()));
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="edit-title">
      <form onSubmit={save}>
        <h2 id="edit-title">{title}</h2>
        {fields
          .filter((field) => !field.when || field.when(values))
          .map((field) => (
            <FieldInput
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(value) => setValues((old) => ({ ...old, [field.name]: value }))}
            />
          ))}
        {problem && <p role="alert">{problem}</p>}
        <div className="actions">
          <button disabled={busy}>Save</button>
          <button type="button" className="quiet" onClick={onClose}>
            Cancel
          </button>
          {item && !deleting && (
            <button type="button" className="quiet danger" onClick={() => setDeleting(true)}>
              Delete
            </button>
          )}
          {item && deleting && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => run(() => rows(server().from(editor.table).delete().eq("id", item.id).select("id").single()))}
            >
              Delete for good
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}

function FieldInput({ field, value, onChange }: { field: Field; value: string; onChange: (value: string) => void }) {
  const helpId = field.help ? `${field.name}-help` : undefined;
  const shared = { id: field.name, required: field.required, "aria-describedby": helpId };
  if (field.type === "yes-no")
    return (
      <label className="check">
        <input type="checkbox" checked={value === "true"} onChange={(e) => onChange(String(e.target.checked))} />
        {field.label}
      </label>
    );
  return (
    <div className="field">
      <label htmlFor={field.name}>
        {field.label}
        {!field.required && <span> (optional)</span>}
      </label>
      {field.type === "long" ? (
        <textarea
          {...shared}
          rows={field.name === "body" ? 10 : 3}
          maxLength={field.max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.type === "choice" ? (
        <select {...shared} value={value} onChange={(e) => onChange(e.target.value)}>
          {field.choices!.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...shared}
          type={field.type === "list" ? "text" : (field.type ?? "text")}
          pattern={field.type === "url" ? "https://.+" : undefined}
          title={field.type === "url" ? "Starts with https://" : undefined}
          maxLength={field.max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {field.help && <small id={helpId}>{field.help}</small>}
    </div>
  );
}

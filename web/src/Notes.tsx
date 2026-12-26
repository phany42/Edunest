import type { ReactNode } from "react";

/** **Bold** and `code` inside a line. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    return part;
  });
}

/** Lesson notes: blank lines between blocks, ## for a heading, - for a list, and whole `code` lines for a program. */
export function Notes({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let code: string[] = [];
  const flush = () => {
    const key = blocks.length;
    if (list.length) blocks.push(<ul key={key}>{list.map((item, i) => <li key={i}>{inline(item)}</li>)}</ul>);
    if (code.length) blocks.push(<pre key={key}>{code.join("\n")}</pre>);
    list = [];
    code = [];
  };
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) {
      if (code.length) flush();
      list.push(line.slice(2));
    } else if (/^`[^`]*`$/.test(line)) {
      if (list.length) flush();
      code.push(line.slice(1, -1));
    } else {
      flush();
      if (line.startsWith("## ")) blocks.push(<h3 key={blocks.length}>{line.slice(3)}</h3>);
      else if (line.trim()) blocks.push(<p key={blocks.length}>{inline(line)}</p>);
    }
  }
  flush();
  return <div className="notes">{blocks}</div>;
}

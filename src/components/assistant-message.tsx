import { Fragment, type ReactNode } from "react";

// Render the assistant's common formatting as React nodes, never raw HTML.
function inline(text: string): ReactNode {
  return text
    .split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : part.startsWith("`") && part.endsWith("`") ? (
        <code key={i}>{part.slice(1, -1)}</code>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    );
}
function cells(line: string) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}
export function AssistantMessage({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  for (let i = 0; i < lines.length; ) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }
    if (/^[-*_]{3,}$/.test(line)) {
      blocks.push(<hr key={i} />);
      i++;
      continue;
    }
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      cells(lines[i + 1]).every((c) => /^:?-{3,}:?$/.test(c))
    ) {
      const headers = cells(line);
      const rows: string[][] = [];
      const key = i;
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(cells(lines[i]));
        i++;
      }
      blocks.push(
        <div key={key} className="assistant-table" role="list">
          {rows.map((row, r) => (
            <div role="listitem" key={r} className="assistant-table-row">
              {headers.map((header, c) => (
                <div key={c}>
                  <span className="assistant-table-label">
                    {inline(header)}
                  </span>
                  <div>{inline(row[c] || "—")}</div>
                </div>
              ))}
            </div>
          ))}
        </div>,
      );
      continue;
    }
    if (/^#{1,6}\s+/.test(line)) {
      blocks.push(<h4 key={i}>{inline(line.replace(/^#{1,6}\s+/, ""))}</h4>);
      i++;
      continue;
    }
    if (/^(?:[-*+] |\d+[.)] )/.test(line)) {
      const ordered = /^\d/.test(line),
        items: ReactNode[] = [];
      const key = i;
      while (i < lines.length && /^(?:[-*+] |\d+[.)] )/.test(lines[i].trim())) {
        items.push(
          <li key={i}>
            {inline(lines[i].trim().replace(/^(?:[-*+] |\d+[.)] )/, ""))}
          </li>,
        );
        i++;
      }
      blocks.push(
        ordered ? <ol key={key}>{items}</ol> : <ul key={key}>{items}</ul>,
      );
      continue;
    }
    const paragraph = [line];
    const key = i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(?:#{1,6}\s|[-*+] |\d+[.)] |[-*_]{3,}$)/.test(lines[i].trim()) &&
      !lines[i].includes("|")
    ) {
      paragraph.push(lines[i].trim());
      i++;
    }
    blocks.push(<p key={key}>{inline(paragraph.join("\n"))}</p>);
  }
  return <div className="assistant-message-content">{blocks}</div>;
}

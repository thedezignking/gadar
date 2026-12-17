import type { ReactNode } from "react";
export function FormattedDescription({ text }: { text: string }) {
  function inline(s: string): ReactNode[] {
    return s
      .split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g)
      .map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**"))
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith("*") && part.endsWith("*"))
          return <em key={i}>{part.slice(1, -1)}</em>;
        const match = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
        if (match)
          return (
            <a
              key={i}
              className="text-primary underline"
              href={match[2]}
              rel="noopener noreferrer"
              target="_blank"
            >
              {match[1]}
            </a>
          );
        return part;
      });
  }
  return (
    <div className="formatted-description">
      {text.split("\n").map((line, i) =>
        line.startsWith("- ") ? (
          <div key={i} className="flex gap-2">
            <span aria-hidden>•</span>
            <span>{inline(line.slice(2))}</span>
          </div>
        ) : (
          <p key={i}>{line ? inline(line) : <br />}</p>
        ),
      )}
    </div>
  );
}

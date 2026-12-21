"use client";

import { Children, Fragment, isValidElement, useState, type ComponentProps, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";
import { ScrollArea } from "../../primitives/scroll/scroll-area";
import { OutlineItem, OutlineList } from "../../primitives/display/outline";
import { parseRefs, splitRefs } from "../../lib/drag-ref";
import { RefChip } from "../../refs/ref-chip";

/** Absolute paths: /a/b/c.ext or C:\a\b\c.ext (at least two segments). */
const FILE_PATH = /(?:\/(?:[a-zA-Z0-9._-]+\/)+[a-zA-Z0-9._-]+)|(?:[A-Za-z]:[/\\](?:[^\s:*?"<>|]+[/\\])*[^\s:*?"<>|]+)/g;

export type MarkdownProps = {
  children: string;
  className?: string;
  /** Called when a link is clicked. Call `e.preventDefault()` yourself to take over (e.g. open in the system browser). */
  onLinkClick?: (href: string, e: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Adds an "Apply" button to fenced code blocks. */
  onApplyCode?: (code: string, language: string) => void;
  /** Adds a "Save as file" button to fenced code blocks. */
  onSaveCodeAsFile?: (code: string, language: string) => void;
  /** Render file paths found in running text as something richer (a card, a link). Return null to leave plain. */
  renderFilePath?: (path: string) => ReactNode | null;
  /** Refs in running text (`task:5b54b2db "Title"`, `model:qwen3:8b`) drawn as chips with their hover card. Default true. */
  refs?: boolean;
};

/** The refs in running text as chips (a string child at a time; code spans and links are left alone). */
function withRefs(children: ReactNode, on: boolean): ReactNode {
  if (!on) return children;
  return Children.map(children, (child, i) => {
    if (typeof child !== "string" || !child.includes(":") || !parseRefs(child).length) return child;
    return <>{splitRefs(child).map((p, j) => (typeof p === "string" ? <Fragment key={`${i}-${j}`}>{p}</Fragment> : <RefChip key={`${i}-${j}`} value={p} />))}</>;
  });
}

function withFilePaths(children: ReactNode, render?: (path: string) => ReactNode | null): ReactNode {
  if (!render) return children;
  return Children.map(children, (child, i) => {
    if (typeof child !== "string") return child;
    if (!child.includes("/") && !/[A-Za-z]:[\\/]/.test(child)) return child;
    const out: ReactNode[] = [];
    let last = 0;
    for (const m of child.matchAll(FILE_PATH)) {
      const card = render(m[0]);
      if (card === null) continue;
      if (m.index! > last) out.push(child.slice(last, m.index));
      out.push(<Fragment key={`${i}-${m.index}`}>{card}</Fragment>);
      last = m.index! + m[0].length;
    }
    if (!out.length) return child;
    if (last < child.length) out.push(child.slice(last));
    return <>{out}</>;
  });
}

function CodeBlock({ code, language, onApplyCode, onSaveCodeAsFile }: { code: string; language: string } & Pick<MarkdownProps, "onApplyCode" | "onSaveCodeAsFile">) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };
  const btn = "flex h-5 items-center gap-1 rounded-sm px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none";
  return (
    <div className="my-2 overflow-hidden rounded-md bg-muted">
      <div className="flex h-6 items-center justify-between bg-secondary px-2 text-xs text-muted-foreground">
        <span className="font-mono">{language || "text"}</span>
        <span className="flex items-center gap-1">
          {onApplyCode && <button type="button" className={btn} onClick={() => onApplyCode(code, language)}>Apply</button>}
          {onSaveCodeAsFile && <button type="button" className={btn} onClick={() => onSaveCodeAsFile(code, language)}>Save as file</button>}
          <button type="button" className={btn} onClick={copy} aria-label="Copy code">
            <Icon name={copied ? "check" : "copy"} size="sm" />
            {copied ? "Copied" : "Copy"}
          </button>
        </span>
      </div>
      <ScrollArea><pre className="p-3 text-xs leading-relaxed"><code className="font-mono">{code}</code></pre></ScrollArea>
    </div>
  );
}

// Lists are the library's OutlineList: bullets or numbers in a marker column, nested lists under a fold arrow on a
// guide line, like the task tree. Module-level so an item can tell a nested list from its other content by type.
type ListProps = { node?: unknown; className?: string; start?: number; children?: ReactNode };
const nested = (c: ReactNode) => isValidElement(c) && (c.type === MdUl || c.type === MdOl);
const hasNested = (children: ReactNode) =>
  Children.toArray(children).some((li) => isValidElement<{ children?: ReactNode }>(li) && Children.toArray(li.props.children).some(nested));
function MdUl({ children }: ListProps) {
  return <OutlineList foldable={hasNested(children)} className="my-2">{children}</OutlineList>;
}
function MdOl({ start, children }: ListProps) {
  return <OutlineList ordered start={start ?? 1} foldable={hasNested(children)} className="my-2">{children}</OutlineList>;
}

const textOf = (node: ReactNode): string => (typeof node === "string" ? node : Array.isArray(node) ? node.map(textOf).join("") : isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : "");

/**
 * Markdown in the system's own type styles (GitHub-flavoured: tables, task lists, strikethrough).
 * Streams fine (re-render with the growing string). Links, code-block actions and file-path rendering are hooks for the host app.
 */
export function Markdown({ children, className, onLinkClick, onApplyCode, onSaveCodeAsFile, renderFilePath, refs = true }: MarkdownProps) {
  const inline = (c: ReactNode) => withFilePaths(withRefs(c, refs), renderFilePath);
  const text = (Tag: "p" | "td", cls?: string) =>
    function T({ node: _n, children: c, ...p }: ComponentProps<typeof Tag> & { node?: unknown }) {
      return <Tag {...(p as object)} className={cls}>{inline(c)}</Tag>;
    };
  return (
    <div className={cn("min-w-0 whitespace-normal text-sm leading-relaxed [overflow-wrap:anywhere]", "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node: _n, ...p }) => <h1 className="mb-2 mt-4 text-lg font-semibold tracking-tight" {...p} />,
          h2: ({ node: _n, ...p }) => <h2 className="mb-2 mt-4 text-base font-semibold tracking-tight" {...p} />,
          h3: ({ node: _n, ...p }) => <h3 className="mb-1 mt-3 text-sm font-semibold" {...p} />,
          h4: ({ node: _n, ...p }) => <h4 className="mb-1 mt-3 text-sm font-medium" {...p} />,
          p: text("p", "my-2"),
          li: ({ node: _n, children: c }) => {
            // a nested list hangs under the item; a task-list checkbox ("- [x]") becomes the planner's status mark
            const parts = Children.toArray(c);
            const sub = parts.filter(nested);
            const box = parts.find((x) => isValidElement<{ type?: string }>(x) && x.props.type === "checkbox");
            const checked = isValidElement<{ checked?: boolean }>(box) && !!box.props.checked;
            const rest = parts.filter((x) => !nested(x) && x !== box);
            return (
              <OutlineItem
                sub={sub.length ? <>{sub}</> : undefined}
                marker={box ? <Icon name={checked ? "circle-check" : "circle"} size="sm" aria-label={checked ? "Done" : "Not done"} /> : undefined}
              >
                {checked ? <span className="text-muted-foreground line-through">{inline(rest)}</span> : inline(rest)}
              </OutlineItem>
            );
          },
          td: text("td", "px-2 py-1"),
          ul: MdUl,
          ol: MdOl,
          a: ({ node: _n, href, ...p }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline-offset-2 hover:underline active:opacity-70 active:transition-none"
              onClick={(e) => href && onLinkClick?.(href, e)}
              {...p}
            />
          ),
          blockquote: ({ node: _n, ...p }) => <blockquote className="my-2 border-l-2 border-border pl-3 text-muted-foreground" {...p} />,
          hr: () => <hr className="my-3 border-border" />,
          table: ({ node: _n, ...p }) => <ScrollArea className="my-2"><table className="w-full text-left text-xs" {...p} /></ScrollArea>,
          th: ({ node: _n, ...p }) => <th className="bg-secondary px-2 py-1 font-medium" {...p} />,
          tr: ({ node: _n, ...p }) => <tr className="even:bg-muted/50" {...p} />,
          input: ({ node: _n, ...p }) => <input {...p} className="mr-1.5 align-middle" />,
          pre: ({ node: _n, children: c }) => {
            // react-markdown gives <pre><code class="language-x">…</code></pre>
            const code = isValidElement<{ className?: string; children?: ReactNode }>(c) ? c : null;
            const language = /language-([\w-]+)/.exec(code?.props.className ?? "")?.[1] ?? "";
            return <CodeBlock code={textOf(code?.props.children ?? c).replace(/\n$/, "")} language={language} onApplyCode={onApplyCode} onSaveCodeAsFile={onSaveCodeAsFile} />;
          },
          code: ({ node: _n, className: c, children: ch, ...p }) => (
            <code className={cn("rounded-sm bg-secondary px-1 py-0.5 font-mono text-[0.85em]", c)} {...p}>
              {ch}
            </code>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

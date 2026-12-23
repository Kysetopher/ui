// The gallery's registry: one entry per thing shown, each with the components it shows and its states (default,
// disabled, loading, error…), a demo to render for each. A gallery page draws its entries (`<RegistryPage page="main" />`);
// `npm run gallery:check` reads the same entries to say which exported components nothing shows.
//
// An entry is declared as `entry({ id, page, title, shows: [...], demos: [...] })` with `id`, `page`, `title` and `shows`
// first and as plain literals: the check script (plain Node, no TypeScript) reads them from the source.
import { Fragment, useEffect, useState, type ReactNode } from "react";

export type Demo = { state: string; render: (props?: any) => ReactNode };
export type Entry = {
  id: string;
  page: string;
  title: string;
  /** the exported components this entry draws: the check holds each to a `<Name` in the page's source */
  shows: string[];
  demos: Demo[];
};

const entries: Entry[] = [];

/** Register an entry. Order of registration is the order on the page. */
export function entry(e: Entry): Entry {
  if (entries.some((x) => x.id === e.id)) throw new Error(`gallery: two entries are called "${e.id}"`);
  if (!e.demos.length) throw new Error(`gallery: entry "${e.id}" has no demo`);
  entries.push(e);
  return e;
}

export const entriesOf = (page: string): Entry[] => entries.filter((e) => e.page === page);

const Heading = ({ children }: { children: ReactNode }) => (
  <h2 className="text-xs uppercase tracking-wide text-muted-foreground">{children}</h2>
);

/** One entry: its title, then its demos (labelled by state when there is more than one). */
export function EntryView({ entry: e, props }: { entry: Entry; props?: unknown }) {
  return (
    <section className="space-y-3" data-entry={e.id}>
      <Heading>{e.title}</Heading>
      {e.demos.map((d) => (
        <div key={d.state} className="space-y-2" data-state={d.state}>
          {e.demos.length > 1 && <div className="text-xs text-muted-foreground">{d.state}</div>}
          {d.render(props)}
        </div>
      ))}
    </section>
  );
}

/** A page: its entries, in the order they were registered. `bare`: just the demos, no headings (a page that draws its
 * own frames); `props` go to every demo's render (a page the server render feeds data, gallery/audio.tsx). */
export function RegistryPage({ page, className = "space-y-8", header, bare, props }: {
  page: string; className?: string; header?: ReactNode; bare?: boolean; props?: unknown;
}) {
  return (
    <div className={className}>
      {header}
      {entriesOf(page).map((e) => bare
        ? e.demos.map((d) => <Fragment key={`${e.id}/${d.state}`}>{d.render(props)}</Fragment>)
        : <EntryView key={e.id} entry={e} props={props} />)}
    </div>
  );
}

/** The theme switcher the pages share: sets `data-theme` on the document. */
export function ThemeBar({ themes, children }: { themes: string[]; children: (theme: string, set: (t: string) => void) => ReactNode }) {
  const [theme, setTheme] = useState(themes[0]);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  return <>{children(theme, setTheme)}</>;
}

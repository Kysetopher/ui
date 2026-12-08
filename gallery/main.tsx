import { StrictMode, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Badge, Button, Icon, Input, NavItem, Separator, icons, type IconName } from "../src";
import "./gallery.css";

const ICONS: Record<string, IconName> = { Home: "house", GitHub: "folder-git", Downloads: "download", Settings: "settings" };
const THEMES = ["mono", "light", "nord", "dracula", "tokyo-night", "catppuccin"];

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3">
    <h2 className="text-xs uppercase tracking-wide text-muted-foreground">{title}</h2>
    {children}
  </section>
);

function Gallery() {
  const [theme, setTheme] = useState("mono");
  const [active, setActive] = useState("Downloads");
  document.documentElement.dataset.theme = theme;
  return (
    <div className="mx-auto max-w-3xl space-y-8 p-8">
      <div className="flex flex-wrap gap-1">
        {THEMES.map((t) => (
          <Button key={t} variant={t === theme ? "primary" : "default"} onClick={() => setTheme(t)}>{t}</Button>
        ))}
      </div>

      <Section title="Type scale">
        {(["xs", "sm", "base", "lg", "xl", "2xl"] as const).map((s) => (
          <div key={s} className={`text-${s}`}>text-{s} — The quick brown fox jumps over the lazy dog</div>
        ))}
      </Section>

      <Section title="Button">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Default</Button>
          <Button variant="primary" icon="send">Primary</Button>
          <Button variant="ghost" icon="refresh-cw">Ghost</Button>
          <Button variant="danger" icon="trash-2">Danger</Button>
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
          <Button size="icon" variant="ghost" aria-label="Settings"><Icon name="settings" /></Button>
          <Button size="icon" aria-label="Close"><Icon name="x" /></Button>
        </div>
      </Section>

      <Section title="NavItem (sidebar / quick access)">
        <div className="w-60 bg-card py-1">
          {(["Home", "GitHub", "Downloads", "Settings"] as const).map((n) => (
            <NavItem key={n} icon={({ Home: "house", GitHub: "folder-git", Downloads: "download", Settings: "settings" } as Record<string, IconName>)[n]} active={active === n} count={n === "Downloads" ? 12 : undefined} onClick={() => setActive(n)}>
              {n}
            </NavItem>
          ))}
        </div>
      </Section>

      <Section title="Input">
        <div className="flex max-w-sm flex-col gap-2">
          <Input placeholder="Plain" />
          <Input icon="search" placeholder="Search…" />
          <Input disabled placeholder="Disabled" />
        </div>
      </Section>

      <Section title="Badge">
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="good" icon="circle-check">Ready</Badge>
          <Badge tone="warn" icon="triangle-alert">Check</Badge>
          <Badge tone="bad">Failed</Badge>
          <Badge tone="info">Info</Badge>
        </div>
      </Section>

      <Section title="Separator">
        <div className="flex h-6 items-center gap-3">
          <span>One</span><Separator orientation="vertical" /><span>Two</span>
        </div>
        <Separator />
      </Section>

      <Section title={`Icons (${Object.keys(icons).length})`}>
        <div className="grid grid-cols-6 gap-2 text-xs text-muted-foreground sm:grid-cols-8">
          {(Object.keys(icons) as IconName[]).map((n) => (
            <div key={n} className="flex flex-col items-center gap-1 py-2"><Icon name={n} className="text-foreground" /><span className="truncate">{n}</span></div>
          ))}
        </div>
      </Section>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Gallery /></StrictMode>);

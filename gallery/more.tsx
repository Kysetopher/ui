import { createRoot } from "react-dom/client";
import { useEffect, useState, type ReactNode } from "react";
import "./gallery.css";
import { Button as GButton, Accordion, AccordionContent, AccordionItem, AccordionTrigger, ColorPicker, CopyableCell, FieldPicker, HoverCard, HoverCardContent, HoverCardTrigger, PhoneInput, PriorityBadge, PriorityMark, ProgressBar, RadioCard, RadioGroup, RadioGroupItem, ReferenceChip, ScrollableCard, SearchCard, TagSelect, Segmented } from "../src";
import { DateTimePicker, TimePicker, YearPicker } from "../src/widgets/calendar";
import { CreditDonut, NoticePanel, PaymentForm, PaymentMethodCard, PaymentMethodMini, PlanBadge, PricingCards, TopupCard } from "../src/widgets/billing";
import { ChatChoices, ChatComposer, ChatLog, ChatMessage, ChatSuggestions, ChatThinking, DiffReview, PlanCard } from "../src/widgets/chat";
import { SPLASHES, Splash } from "../src/splash";
import { DataTable, type ColumnDef } from "../src/widgets/table";
import { RefChip, RefRow, RefText, ModelRow, modelFromSurface, type DragRef } from "../src";
import { BannerHeader, ContextMenu, IconListItem, LogoLinkCard, NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger, SocialLinks, YouTubeEmbed, useToast, ToastProvider, Tree, Field, Input, StepFlow, useStepFlow, Choice, EmptyState, ScoreMeter, Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, Stat } from "../src";

type Row = { name: string; score: number };
const ROWS: Row[] = [{ name: "Acme", score: 82 }, { name: "Globex", score: 55 }, { name: "Initech", score: 31 }];
const COLS: ColumnDef<Row, unknown>[] = [{ accessorKey: "name", header: "Name" }, { accessorKey: "score", header: "Score", cell: (c) => <ScoreMeter value={c.getValue() as number} /> }];


function NamePage() {
  const { next } = useStepFlow();
  return (
    <form className="space-y-3 p-4" onSubmit={(e) => { e.preventDefault(); next({ name: new FormData(e.currentTarget).get("name") }); }}>
      <Field label="Your name" required><Input name="name" required /></Field>
      <GButton type="submit" variant="primary">Continue</GButton>
    </form>
  );
}

function StepFlowDemo() {
  const [done, setDone] = useState<string>("");
  return (
    <div className="space-y-2">
      <div className="h-64 border border-border">
        <StepFlow
          linear
          onFinish={(d) => setDone(JSON.stringify(d))}
          steps={[
            { id: "name", title: "Name", hasInternalNext: true, content: <NamePage /> },
            { id: "about", title: "About", content: <p className="p-4 text-sm">Any page of questions goes here.</p> },
            { id: "done", title: "Summary", content: <p className="p-4 text-sm">Review, then Finish.</p> },
          ]}
        />
      </div>
      {done && <p className="text-xs text-muted-foreground">onFinish: {done}</p>}
    </div>
  );
}

function MoreLifted() {
  const toast = useToast();
  return (
    <div className="space-y-4">
      <BannerHeader className="text-3xl md:text-4xl">Banner header</BannerHeader>
      <ContextMenu items={[{ label: "Open" }, { label: "Rename", shortcut: "F2" }, { separator: true }, { label: "Delete" }]} className="border border-dashed border-border p-6 text-sm text-muted-foreground">Right-click (or long-press) here</ContextMenu>
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Products</NavigationMenuTrigger>
            <NavigationMenuContent><ul className="grid w-56 gap-1 p-2 text-sm"><li><NavigationMenuLink href="#a">Alpha</NavigationMenuLink></li><li><NavigationMenuLink href="#b">Beta</NavigationMenuLink></li></ul></NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem><NavigationMenuLink href="#c" className="px-3 text-sm">Docs</NavigationMenuLink></NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      <ul className="space-y-1 text-sm"><IconListItem icon="check">Square corners, theme tokens</IconListItem><IconListItem icon="mail">hello@example.com</IconListItem></ul>
      <SocialLinks showLabel links={[{ label: "GitHub", href: "https://github.com", icon: "github" }, { label: "Mail", href: "mailto:a@b.c", icon: "mail" }]} />
      <div className="max-w-xs"><LogoLinkCard href="https://example.com" title="Example" subtitle="Partner" description="A link card with a logo badge." logo={<span className="text-xs">LOGO</span>} /></div>
      <div className="max-w-sm"><YouTubeEmbed url="https://youtu.be/dQw4w9WgXcQ" /></div>
      <Tree selectedIds={["a2", "b"]} nodes={[{ id: "a", label: "Folder", defaultOpen: true, children: [{ id: "a1", label: "One" }, { id: "a2", label: "Two (multi-selected)" }] }, { id: "b", label: "Leaf" }]} />
      <div className="flex gap-2"><GButton onClick={() => toast.push({ title: "Top centre", body: "Positioned toast", position: "top-center", durationMs: 2500 })}>Toast top-center</GButton><GButton onClick={() => toast.push({ title: "Bottom right", tone: "good" })}>Toast bottom-right</GButton></div>
    </div>
  );
}

function Lifted() {
  const [c, setC] = useState("Yes");
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Open" value={12} hint="this week" icon="inbox" /><Stat label="Sent" value={48} /><EmptyState icon="inbox" title="Nothing yet">Items land here.</EmptyState></div>
      <Choice value={c} onChange={setC} options={["Yes", "No", "Maybe"]} />
      <div className="h-48 flex flex-col"><DataTable columns={COLS} data={ROWS} contextMenu={(r) => [{ label: `${r.length} row(s)`, onSelect: () => {} }]} /></div>
      <Sheet><SheetTrigger asChild><GButton>Open sheet</GButton></SheetTrigger><SheetContent><SheetHeader><SheetTitle>Side panel</SheetTitle></SheetHeader></SheetContent></Sheet>
    </div>
  );
}

const REFS: DragRef[] = [
  { kind: "task", id: "5b54b2db", title: "Job search: triage step stalls", data: { id: "5b54b2db", title: "Job search: triage step stalls", status: "in progress", priority: 0.75, due: "2026-12-21", assignee: "claude", detail: "No leads triaged since Friday" } },
  { kind: "project", id: "31f112cd", title: "Shareable desktop", data: { id: "31f112cd", title: "Shareable desktop", rollup: { done: 42, total: 57 } } },
  { kind: "event", id: "d3cf444d", title: "Dentist", data: { start: "2026-12-23T09:30", end: "2026-12-23T10:15", location: "Main St 12" } },
  { kind: "model", id: "claude:cli:kyser", data: modelFromSurface({ surface: "claude:cli:kyser", account: "kyser", available: true, windows: [{ window: "5-hour", used_pct: 34, resets: "2026-12-21T22:00:00Z" }, { window: "week", used_pct: 81, resets: "2026-12-25T08:00:00Z", estimated: true }] }) },
  { kind: "model", id: "local:qwen3:8b" },
  { kind: "session", id: "236f1cda-c169-450b-95dd-7016d8176e65", data: { title: "Drag refs everywhere", model: "claude-opus-5-5", account: "NoCap", surface: "app", state: "working", task: "38fcf5f8", since: "2026-12-21T17:00:00Z", activity: [{ text: "Edited kinds.tsx" }, { kind: "command", text: "npm run check" }] } },
  { kind: "build", id: "5a437e1b", data: { id: "5a437e1b", kind: "build", state: "building", requests: [{ why: "drag refs: planner + assistant" }], step: "building", detail: "13/16 built", progress: 0.8, result: null } },
  { kind: "commit", id: "ui@ae243b6", title: "Drag and drop refs", data: { sha: "ae243b6", repo: "ui", subject: "Drag and drop refs", date: "2026-12-21T17:20:00Z" } },
  { kind: "generation", id: "429", data: { number: 429, date: "2026-12-21 09:32", current: true, why: "drag refs", changed: ["assistant", "agent"] } },
  { kind: "file", id: "/home/chris/system/docs/ui-library.md", title: "ui-library.md", data: { size: 18234 } },
  { kind: "media", id: "/home/chris/Pictures/Screenshots/shot.png", title: "shot.png", data: { media: "image", width: 1920, height: 1080, size: 412000, of: "the focused window" } },
  { kind: "service", id: "agentd", data: { scope: "user", state: "running", since: "2026-12-21T09:32:00Z", memory: 52_000_000, description: "Local agent gateway" } },
  { kind: "service", id: "ollama", data: { scope: "system", state: "failed" } },
];

function RefsDemo() {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap gap-1.5">{REFS.map((r, i) => <RefChip key={i} value={r} />)}</div>
      <p><RefText>{'Look at task:5b54b2db "Job search: triage step stalls" on model:claude:cli:kyser, built in build:5a437e1b.'}</RefText></p>
      <div className="max-w-md space-y-1"><RefRow value={REFS[0]} /><ModelRow model={REFS[3].data as never} /></div>
    </div>
  );
}

function ChatDemo() {
  const [msgs, setMsgs] = useState<{ role: "user" | "assistant"; text: string }[]>([
    { role: "assistant", text: "Tell me where to look and what you want. Try one of these:" },
  ]);
  const [busy, setBusy] = useState(false);
  const send = (text: string) => {
    setMsgs((m) => [...m, { role: "user", text }]);
    setBusy(true);
    setTimeout(() => { setMsgs((m) => [...m, { role: "assistant", text: `You said: ${text}` }]); setBusy(false); }, 900);
  };
  return (
    <div className="flex h-96 flex-col border border-border">
      <ChatLog repinOn={msgs.length}>
        {msgs.map((m, i) => (
          <ChatMessage key={i} role={m.role}>
            {m.text}
            {i === 0 && <ChatSuggestions items={["Find motivated sellers in Texas", "Where are the best areas?"]} onPick={send} stacked />}
            {i === 0 && <ChatChoices ranked choices={[{ id: "a", title: "Austin, TX", meta: "961k people", details: [{ label: "Growth", value: "+2.1%" }, { label: "Income", value: "$82k" }] }, { id: "b", title: "San Antonio, TX", meta: "1.4M people", details: [{ label: "Growth", value: "+1.4%" }] }]} onPick={(c) => send(String(c.title))} note="Ranked on Census indicators." />}
          </ChatMessage>
        ))}
        {busy && <ChatThinking />}
      </ChatLog>
      <ChatComposer onSend={send} busy={busy} placeholder="Ask anything…" />
    </div>
  );
}
const OLD = "function greet(name) {\n  console.log('hello ' + name);\n  return true;\n}\n\nexport default greet;";
const NEW = "function greet(name, loud = false) {\n  const text = `hello ${name}`;\n  console.log(loud ? text.toUpperCase() : text);\n  return true;\n}\n\nexport default greet;";
const PLANS = { steel: { label: "Steel", chevrons: 1 as const, color: "#7d8799", deep: "#555e6e", ink: "#10131a" }, silver: { label: "Silver", chevrons: 2 as const, color: "#e4e7ec", deep: "#aab0bb", ink: "#1d2127" }, platinum: { label: "Platinum", chevrons: 3 as const, color: "#cbc0f0", deep: "#9a8bd0", ink: "#24183f" } };
const THEMES = ["mono", "light", "midnight", "daybreak", "oasis", "ember", "arcana", "lunar-bloom", "saturnine", "solar-oracle", "nord", "dracula"];
const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border border-border bg-card p-4"><h2 className="mb-3 text-xs uppercase tracking-wide text-muted-foreground">{title}</h2>{children}</section>
);
const PALETTE = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899"].map((c) => ({ key: c, label: c, color: c }));
const FIELDS = [
  { id: "name", label: "Name", group: "Basics", tab: "main", count: 40 }, { id: "email", label: "Email", group: "Basics", tab: "main", count: 31 },
  { id: "age", label: "Age", group: "Basics", tab: "main", badge: "#", count: 22 }, { id: "kw", label: "Solar kW", group: "Solar", tab: "solar", badge: "#", count: 0 },
  { id: "roof", label: "Roof area", group: "Solar", tab: "solar", badge: "#", count: 12 }, { id: "phone", label: "Phone", group: "Contacts", tab: "contacts", count: 28 },
];
const TAGS = ["Apartment", "Bakery", "Cinema", "Dentist", "Farm", "Gym", "Hotel", "Library"].map((l) => ({ value: l, label: l }));

function App() {
  const [theme, setTheme] = useState("mono");
  const [phone, setPhone] = useState("");
  const [tags, setTags] = useState<string[]>(["Bakery"]);
  const [color, setColor] = useState<string | undefined>("#3b82f6");
  const [field, setField] = useState<string | undefined>("age");
  const [year, setYear] = useState<number | undefined>();
  const [time, setTime] = useState<string | null>("09:30");
  const [radio, setRadio] = useState("b");
  const [q, setQ] = useState("");
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">Theme</span><Segmented value={theme} onChange={setTheme} options={THEMES.map((t) => ({ value: t, label: t }))} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="PhoneInput"><PhoneInput value={phone} onValueChange={setPhone} /><p className="mt-2 text-xs text-muted-foreground">{phone || "(empty)"}</p></Card>
        <Card title="DateTimePicker · TimePicker · YearPicker"><div className="flex gap-2"><DateTimePicker /><TimePicker value={time} onChange={setTime} /><YearPicker value={year} onChange={setYear} className="w-32" /></div></Card>
        <Card title="TagSelect"><TagSelect options={TAGS} value={tags} onChange={setTags} /></Card>
        <Card title="RadioGroup · RadioCard">
          <RadioGroup value={radio} onValueChange={setRadio}>
            <div className="flex items-center gap-2 text-sm"><RadioGroupItem id="ra" value="a" /><label htmlFor="ra">Option A</label></div>
            <div className="flex items-center gap-2 text-sm"><RadioGroupItem id="rb" value="b" /><label htmlFor="rb">Option B</label></div>
            <RadioCard value="c" label="Card option" description="The whole row is the target" />
          </RadioGroup>
        </Card>
        <Card title="ColorPicker · FieldPicker · CopyableCell">
          <div className="flex items-center gap-3"><ColorPicker colors={PALETTE} value={color} onChange={setColor} /><span className="text-xs text-muted-foreground">{color ?? "none"}</span><CopyableCell value="sk_live_8f3a1c" /></div>
          <div className="mt-3"><FieldPicker fields={FIELDS} total={40} value={field} onChange={setField} tabs={[{ value: "main", label: "Main", icon: "file-text" }, { value: "solar", label: "Solar", color: "#eab308" }, { value: "contacts", label: "Contacts", color: "#3b82f6" }]} /></div>
        </Card>
        <Card title="ProgressBar">
          <div className="space-y-2"><ProgressBar label="Credits" value={640} max={1000} delta="+12%" /><ProgressBar label="Storage" value={910} max={1000} delta="-3" showHandle /><ProgressBar thin value={40} max={100} /></div>
        </Card>
        <Card title="Chat (ChatLog · ChatMessage · ChatSuggestions · ChatChoices · ChatComposer)"><ChatDemo /></Card>
        <Card title="DiffReview"><DiffReview files={[{ path: "/src/greet.ts", before: OLD, after: NEW }, { path: "/src/util.ts", before: "export const a = 1;", after: "export const a = 2;\nexport const b = 3;" }]} onAccept={() => {}} onReject={() => {}} onAcceptAll={() => {}} onRejectAll={() => {}} onEdit={() => {}} /></Card>
        <Card title="PlanCard"><PlanCard title="Organise Downloads" steps={[{ id: "1", title: "Scan 214 files", status: "done", detail: "Found 12 types" }, { id: "2", title: "Create folders", status: "done" }, { id: "3", title: "Move images", status: "running" }, { id: "4", title: "Move documents", status: "pending" }, { id: "5", title: "Delete empty folders", status: "skipped" }, { id: "6", title: "Write summary", status: "failed", detail: "Permission denied: /root" }]} /></Card>
        <Card title="PriorityBadge, PriorityMark">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">{[0, 0.25, 0.5, 0.75, 1].map((v) => <PriorityBadge key={v} value={v} />)}</div>
            <div className="flex flex-wrap items-center gap-2">{[0.25, 0.5, 0.75, 1].map((v) => <PriorityBadge key={v} value={v} size="md" />)}<PriorityBadge value={0.7} size="lg" /></div>
            <div className="flex flex-wrap items-center gap-3">{[0.25, 0.5, 0.75, 1].map((v) => <PriorityBadge key={v} value={v} label={false} />)}{[0, 0.25, 0.5, 0.75, 1].map((v) => <PriorityMark key={v} value={v} size={14} />)}</div>
          </div>
        </Card>
        <Card title="Billing: PlanBadge, CreditDonut, PaymentMethod, NoticePanel">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2"><PlanBadge plan={PLANS.steel} size="sm" /><PlanBadge plan={PLANS.silver} /><PlanBadge plan={PLANS.platinum} size="lg" meter={0.62} /></div>
            <div className="flex items-center gap-6"><CreditDonut total={1000} segments={[{ color: PLANS.platinum.color, value: 600 }, { color: "#eab308", value: 200 }]} /><CreditDonut total={1000} size={72} strokeWidth={8} segments={[{ color: PLANS.silver.color, value: 1000 }, { color: "#eab308", value: 400 }]} /></div>
            <PaymentMethodCard value={{ brand: "visa", last4: "4242", expMonth: 8, expYear: 2031 }} />
            <PaymentMethodMini value={{ brand: "visa", last4: "4242", expMonth: 1, expYear: 2020 }} />
            <NoticePanel compact title="Your last payment didn't go through" body="New searches are paused until it's paid."><div><GButton variant="primary">Pay now</GButton></div></NoticePanel>
          </div>
        </Card>
        <Card title="PricingCards"><PricingCards currentId="silver" plans={[{ id: "steel", name: "Steel", style: PLANS.steel, price: "USD 29", period: "/mo", allowance: "1,000 credits a month", note: "2.9c per credit" }, { id: "silver", name: "Silver", style: PLANS.silver, price: "USD 79", period: "/mo", allowance: "3,500 credits a month", note: "2.3c per credit", highlight: true }, { id: "platinum", name: "Platinum", style: PLANS.platinum, price: "USD 199", period: "/mo", allowance: "10,000 credits a month", note: "2.0c per credit" }]} renderAction={(p, cur) => cur ? <span className="block text-center text-sm text-muted-foreground">Current plan</span> : <GButton className="w-full">Choose {p.name}</GButton>} /></Card>
        <Card title="TopupCard and PaymentForm"><TopupCard segments={[{ color: PLANS.platinum.color, value: 500 }]} total={1000} previewColor="#eab308" rate={0.05} renderPayment={(d) => <PaymentForm submitLabel={"Pay " + d} onSubmit={async () => ({ error: "Your card was declined (demo)." })}><div className="rounded-md bg-secondary p-3 text-sm text-muted-foreground">Your provider's card field goes here.</div></PaymentForm>}><div className="text-sm">500 of 1,000 credits left</div></TopupCard></Card>
        <Card title="Accordion">
          <Accordion type="single" collapsible defaultValue="a">
            <AccordionItem value="a"><AccordionTrigger icon="file-text">First section</AccordionTrigger><AccordionContent>Content of the first section.</AccordionContent></AccordionItem>
            <AccordionItem value="b"><AccordionTrigger>Second section</AccordionTrigger><AccordionContent>Content of the second.</AccordionContent></AccordionItem>
          </Accordion>
        </Card>
        <Card title="Refs: RefChip (each kind, hover for its card) · RefText · RefRow">
          <RefsDemo />
        </Card>
        <Card title="ReferenceChip · HoverCard">
          <div className="flex items-center gap-3">
            <ReferenceChip reference={{ title: "Guidance on discoverability", authors: "Smith, J.", year: "2025", href: "https://example.com", note: "Short summary of the finding.", tags: [{ label: "Strong", color: "var(--color-good)" }], metadata: { Type: "Report", Sample: "n=412" }, sections: [{ title: "Pain points", items: ["Slow", "Manual"] }, { title: "Targets", people: [{ name: "A. Person", role: "Head of Ops" }] }] }} />
            <HoverCard><HoverCardTrigger asChild><button className="text-sm underline">hover me</button></HoverCardTrigger><HoverCardContent>A plain hover card.</HoverCardContent></HoverCard>
          </div>
        </Card>
        <div className="h-72"><SearchCard title="Items" search={q} onSearchChange={setQ} searchPlaceholder="Filter">{Array.from({ length: 30 }, (_, i) => `Item ${i + 1}`).filter((s) => s.toLowerCase().includes(q.toLowerCase())).map((s) => <div key={s}>{s}</div>)}</SearchCard></div>
        <div className="h-72"><ScrollableCard title="Scrollable">{Array.from({ length: 30 }, (_, i) => <p key={i}>Row {i + 1}</p>)}</ScrollableCard></div>
      </div>
      <h2 className="pt-4 text-xs uppercase tracking-wide text-muted-foreground">Table, stat, sheet, choice</h2>
      <Lifted />
      <h2 className="pt-4 text-xs uppercase tracking-wide text-muted-foreground">Menus, links, toast positions, tree</h2>
      <ToastProvider><MoreLifted /></ToastProvider>
      <h2 className="pt-4 text-xs uppercase tracking-wide text-muted-foreground">StepFlow (tabbed questionnaire)</h2>
      <StepFlowDemo />
      <h2 className="pt-4 text-xs uppercase tracking-wide text-muted-foreground">Splash ({SPLASHES.length})</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SPLASHES.map((s) => (
          <div key={s.id} className="space-y-1"><div className="relative h-36 overflow-hidden border border-border"><Splash name={s.id} /></div><div className="text-xs text-muted-foreground">{s.label}</div></div>
        ))}
      </div>
    </div>
  );
}
// The page, exported so the server-render check (scripts/check-ssr.mjs) can render it outside a browser.
export const GalleryPage = () => (
  <App />
);
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);

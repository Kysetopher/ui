import { createRoot } from "react-dom/client";
import { useState, type ReactNode } from "react";
import "./gallery.css";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger, ColorPicker, CopyableCell, DateTimePicker, FieldPicker, HoverCard, HoverCardContent, HoverCardTrigger,
  PhoneInput, ProgressBar, RadioCard, RadioGroup, RadioGroupItem, ReferenceChip, ScrollableCard, SearchCard, TagSelect, YearPicker, Segmented,
} from "../src";
import { SPLASHES, Splash } from "../src/splash";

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
  const [radio, setRadio] = useState("b");
  const [q, setQ] = useState("");
  document.documentElement.dataset.theme = theme;
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">Theme</span><Segmented value={theme} onChange={setTheme} options={THEMES.map((t) => ({ value: t, label: t }))} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="PhoneInput"><PhoneInput value={phone} onValueChange={setPhone} /><p className="mt-2 text-xs text-muted-foreground">{phone || "(empty)"}</p></Card>
        <Card title="DateTimePicker · YearPicker"><div className="flex gap-2"><DateTimePicker /><YearPicker value={year} onChange={setYear} className="w-32" /></div></Card>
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
        <Card title="Accordion">
          <Accordion type="single" collapsible defaultValue="a">
            <AccordionItem value="a"><AccordionTrigger icon="file-text">First section</AccordionTrigger><AccordionContent>Content of the first section.</AccordionContent></AccordionItem>
            <AccordionItem value="b"><AccordionTrigger>Second section</AccordionTrigger><AccordionContent>Content of the second.</AccordionContent></AccordionItem>
          </Accordion>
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
      <h2 className="pt-4 text-xs uppercase tracking-wide text-muted-foreground">Splash ({SPLASHES.length})</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SPLASHES.map((s) => (
          <div key={s.id} className="space-y-1"><div className="relative h-36 overflow-hidden border border-border"><Splash name={s.id} /></div><div className="text-xs text-muted-foreground">{s.label}</div></div>
        ))}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

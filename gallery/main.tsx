import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { SubmitButton, AppShell, Sidebar, SidebarFooter, SidebarGroup, SidebarHeader, SidebarSection, ScrollArea, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, SortHeader, Breadcrumb, Field, DialogHost, confirm, prompt, Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Icon, Input, Kbd, Label, Menu, Popover, PopoverContent, PopoverTrigger, Skeleton, Spinner, Textarea, PointMenu, NavItem, Segmented, Separator, Switch, Slider, SettingRow, StatusDot, iconNames, type IconName, ButtonGroup, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, PasswordInput, TagInput, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut, AuthForm, type AuthMode, ResizableSidebar, AppHeader, Page, ResizeHandle, PageHeader, SectionCard, EmptyState } from "../src";
import { Calendar, DatePicker, DateRangePicker, CalendarView, type DateRange } from "../src/widgets/calendar";
import { Markdown } from "../src/widgets/markdown";
import { entry, RegistryPage, ThemeBar } from "./lib/registry";
import "./gallery.css";

const ICONS: Record<string, IconName> = { Home: "house", GitHub: "folder-git", Downloads: "download", Settings: "settings" };
const THEMES = ["mono", "light", "nord", "dracula", "tokyo-night", "catppuccin"];

function DialogDemo() {
  return (
    <div className="flex gap-2">
      {(["center", "right"] as const).map((p) => (
        <Dialog key={p}>
          <DialogTrigger asChild><Button>{p === "center" ? "Open dialog" : "Open sheet"}</Button></DialogTrigger>
          <DialogContent placement={p}>
            <DialogHeader><DialogTitle>{p === "center" ? "Dialog" : "Sheet"}</DialogTitle><DialogDescription>Shared Radix dialog, {p} placement.</DialogDescription></DialogHeader>
            <p className="text-sm">Body content.</p>
            <DialogFooter><Button>Cancel</Button><Button variant="primary">Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}

function MenuDemo() {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const items = [
    { label: "Open", icon: "folder" as const, onSelect: () => {} },
    { label: "Copy", icon: "copy" as const, shortcut: "Ctrl+C" },
    { separator: true },
    { label: "Send to", icon: "arrow-up-right" as const, submenu: [{ label: "Desktop" }, { label: "Downloads" }] },
    { label: "Rename", icon: "pencil" as const, disabled: true },
    { label: "Delete", icon: "trash-2" as const, danger: true },
  ];
  return (
    <div className="flex items-center gap-3">
      <Menu items={items}><Button icon="plus">Dropdown</Button></Menu>
      <div onContextMenu={(e) => { e.preventDefault(); setAt({ x: e.clientX, y: e.clientY }); }} className="rounded-md border border-dashed border-border px-6 py-3 text-sm text-muted-foreground">Right-click here</div>
      {at && <PointMenu at={at} items={items} onClose={() => setAt(null)} />}
    </div>
  );
}

function DateDemo() {
  const [d, setD] = useState<Date | null>(null);
  const [r, setR] = useState<DateRange | null>(null);
  const [c, setC] = useState<Date>(new Date());
  return (
    <div className="flex flex-wrap items-start gap-6">
      <Calendar value={c} onChange={setC} />
      <div className="flex flex-col gap-3">
        <DatePicker value={d} onChange={setD} clearable />
        <DateRangePicker value={r} onChange={setR} />
        <div className="flex gap-2"><Button icon="save" onClick={() => new Promise((r) => setTimeout(r, 1200))}>Save (async)</Button><Button onClick={() => new Promise((_, rej) => setTimeout(() => rej(new Error("nope")), 800))} onError={() => {}}>Fails</Button></div>
        <ButtonGroup><Button>Day</Button><Button>Week</Button><Button>Month</Button></ButtonGroup>
      </div>
    </div>
  );
}

function InputBarsDemo() {
  const [q, setQ] = useState("");
  const [tags, setTags] = useState(["12345"]);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("sign-in");
  return (
    <div className="flex flex-wrap items-start gap-8">
      <div className="flex w-80 flex-col gap-3">
        <InputGroup>
          <InputGroupAddon><Icon name="search" /></InputGroupAddon>
          <InputGroupInput placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-0" />
          <InputGroupAddon align="end">
            {q && <InputGroupButton aria-label="Clear" onClick={() => setQ("")}><Icon name="x" /></InputGroupButton>}
            <Kbd>/</Kbd>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon><InputGroupText>https://</InputGroupText></InputGroupAddon>
          <InputGroupInput placeholder="example.com" className="pl-0" />
        </InputGroup>
        <PasswordInput placeholder="Password" />
        <TagInput value={tags} onChange={setTags} placeholder="Zip codes" validate={(v) => /^\d{5}$/.test(v)} />
        <div><Button onClick={() => setOpen(true)}>Open palette</Button><span className="ml-2 text-xs text-muted-foreground">or type in the list below</span></div>
        <Command className="h-48">
          <CommandInput placeholder="Type a command…" />
          <CommandList><CommandEmpty>No results.</CommandEmpty>
            <CommandGroup heading="Files"><CommandItem><Icon name="file" />New file<CommandShortcut>Ctrl N</CommandShortcut></CommandItem><CommandItem><Icon name="folder-tree" />Go to folder</CommandItem></CommandGroup>
            <CommandGroup heading="View"><CommandItem><Icon name="settings" />Settings</CommandItem></CommandGroup>
          </CommandList>
        </Command>
        <CommandDialog open={open} onOpenChange={setOpen}><CommandInput placeholder="Search commands…" /><CommandList><CommandEmpty>No results.</CommandEmpty><CommandGroup heading="Actions"><CommandItem onSelect={() => setOpen(false)}>Refresh</CommandItem><CommandItem onSelect={() => setOpen(false)}>Toggle theme</CommandItem></CommandGroup></CommandList></CommandDialog>
      </div>
      <div className="flex w-80 flex-col gap-3">
        <Segmented value={mode} onChange={(v) => setMode(v as AuthMode)} options={[{ value: "sign-in", label: "Sign in" }, { value: "sign-up", label: "Sign up" }, { value: "reset", label: "Reset" }]} />
        <AuthForm key={mode} mode={mode} confirmPassword onSubmit={async () => { await new Promise((r) => setTimeout(r, 800)); throw new Error("Demo: no backend"); }} footer="Forgot your password?" />
      </div>
    </div>
  );
}

function ResizeDemo() {
  const [w, setW] = useState(160);
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div className="flex h-16">
        <div className="flex items-center bg-secondary px-3 text-sm" style={{ width: w }}>{w}px</div>
        <ResizeHandle onResize={(d) => setW((x) => Math.max(80, Math.min(400, x + d)))} />
        <div className="flex flex-1 items-center bg-muted px-3 text-sm text-muted-foreground">drag the bar, or focus it and use arrows</div>
      </div>
      <PageHeader title="Page title"><Button size="md">Action</Button></PageHeader>
      <SectionCard title="Section" hint="Rows divided by hairlines"><SettingRow label="One"><Switch label="s" checked onChange={() => {}} /></SettingRow><SettingRow label="Two"><Switch label="s" checked={false} onChange={() => {}} /></SettingRow></SectionCard>
      <EmptyState>Nothing here yet.</EmptyState>
    </div>
  );
}

function ShellDemo() {
  const [scroll, setScroll] = useState<"auto" | "fill">("auto");
  return (
    <div className="h-80 overflow-hidden rounded-md border border-border">
      <AppShell
        sidebar={
          <ResizableSidebar defaultWidth={180}>
            <SidebarHeader>Demo</SidebarHeader>
            <SidebarSection><NavItem icon="house" active>Home</NavItem><NavItem icon="folder">Files</NavItem><NavItem icon="settings">Settings</NavItem></SidebarSection>
          </ResizableSidebar>
        }
      >
        <Page
          scroll={scroll}
          header={<AppHeader title="Page title" subtitle="Header sits beside the sidebar" actions={<Segmented value={scroll} onChange={(v) => setScroll(v as "auto" | "fill")} options={[{ value: "auto", label: "auto" }, { value: "fill", label: "fill" }]} />}><Input icon="search" placeholder="Search" className="max-w-xs" /></AppHeader>}
        >
          {scroll === "fill" ? <div className="min-h-0 flex-1 overflow-auto">{Array.from({ length: 40 }, (_, i) => <div key={i} className="py-1 text-sm">row {i}</div>)}</div> : Array.from({ length: 40 }, (_, i) => <div key={i} className="py-1 text-sm">row {i}</div>)}
        </Page>
      </AppShell>
    </div>
  );
}

function SegDemo() {
  const [v, setV] = useState("all");
  return <Segmented value={v} onChange={setV} options={[{ value: "all", label: "All", count: 74 }, { value: "build", label: "Build", count: 51 }, { value: "skip", label: "Skip", count: 16 }]} />;
}

function NavDemo() {
  const [active, setActive] = useState("Downloads");
  return (
    <div className="w-60 bg-card py-1">
      {(["Home", "GitHub", "Downloads", "Settings"] as const).map((n) => (
        <NavItem key={n} icon={({ Home: "house", GitHub: "folder-git", Downloads: "download", Settings: "settings" } as Record<string, IconName>)[n]} active={active === n} count={n === "Downloads" ? 12 : undefined} onClick={() => setActive(n)}>
          {n}
        </NavItem>
      ))}
    </div>
  );
}

entry({
  id: "type-scale",
  page: "main",
  title: "Type scale",
  shows: [],
  demos: [{ state: "default", render: () => (
    <>
    {(["xs", "sm", "base", "lg", "xl", "2xl"] as const).map((s) => (
      <div key={s} className={`text-${s}`}>text-{s} — The quick brown fox jumps over the lazy dog</div>
    ))}
    </>
  ) }],
});

entry({
  id: "button",
  page: "main",
  title: "Button",
  shows: ["Button", "Icon", "SubmitButton"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="flex flex-wrap items-center gap-2">
      <Button>Default</Button>
      <Button variant="primary" icon="send">Primary</Button>
      <Button variant="ghost" icon="refresh-cw">Ghost</Button>
      <Button variant="danger" icon="trash-2">Danger</Button>
      <Button loading>Loading</Button>
      <Button disabled>Disabled</Button>
      <Button size="icon" variant="ghost" aria-label="Settings"><Icon name="settings" /></Button>
      <Button size="icon" aria-label="Close"><Icon name="x" /></Button>
      <form action={() => new Promise((r) => setTimeout(r, 1500))}>
        <SubmitButton variant="primary">Submit (form action)</SubmitButton>
      </form>
    </div>
    </>
  ) }],
});

entry({
  id: "navitem-sidebar-quick-access",
  page: "main",
  title: "NavItem (sidebar / quick access)",
  shows: ["NavItem"],
  demos: [{ state: "default", render: () => (
    <NavDemo />
  ) }],
});

entry({
  id: "input",
  page: "main",
  title: "Input",
  shows: ["Input"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="flex max-w-sm flex-col gap-2">
      <Input placeholder="Plain" />
      <Input icon="search" placeholder="Search…" />
      <Input disabled placeholder="Disabled" />
    </div>
    </>
  ) }],
});

entry({
  id: "badge",
  page: "main",
  title: "Badge",
  shows: ["Badge", "Icon"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="flex flex-wrap gap-2">
      <Badge>Neutral</Badge>
      <Badge tone="good" icon="circle-check">Ready</Badge>
      <Badge tone="warn" icon="triangle-alert">Check</Badge>
      <Badge tone="bad">Failed</Badge>
      <Badge tone="info">Info</Badge>
    </div>
    <p className="mt-3 text-xs text-muted-foreground">Every pill is a Badge: categories (any colour), filters (on / off), chips you click, links, removable entries.</p>
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <Badge color="#c678dd">Category</Badge>
      <Badge color="#61afef" variant="outline">Outline</Badge>
      <Badge variant="text" color="#98c379" icon="circle-check" iconOnly description="Strong evidence">Strong</Badge>
      <BadgeFilters />
      <Badge size="md" onClick={() => undefined}>Suggested reply</Badge>
      <Badge size="md" href="https://example.com">Open link <Icon name="external-link" size="sm" /></Badge>
      <Badge onRemove={() => undefined} removeLabel="Remove design">design</Badge>
    </div>
    </>
  ) }],
});

entry({
  id: "separator",
  page: "main",
  title: "Separator",
  shows: ["Separator"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="flex h-6 items-center gap-3">
      <span>One</span><Separator orientation="vertical" /><span>Two</span>
    </div>
    <Separator />
    </>
  ) }],
});

entry({
  id: "settingrow-slider-statusdot",
  page: "main",
  title: "SettingRow, Slider, StatusDot",
  shows: ["Card", "CardContent", "SettingRow", "Slider", "StatusDot", "Switch"],
  demos: [{ state: "default", render: () => (
    <>
    <SettingsDemo />
    </>
  ) }],
});

entry({
  id: "card-checkbox-switch-segmented",
  page: "main",
  title: "Card, Checkbox, Switch, Segmented",
  shows: ["Card", "CardContent", "CardDescription", "CardHeader", "CardTitle", "Checkbox", "Segmented", "Switch"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="flex flex-wrap items-start gap-6">
      <Card className="w-64">
        <CardHeader><div><CardTitle>Card title</CardTitle><CardDescription>Description</CardDescription></div></CardHeader>
        <CardContent>Content goes here.</CardContent>
      </Card>
      <div className="flex flex-col gap-3">
        <label className="flex items-center gap-2"><Checkbox defaultChecked /> Checked</label>
        <label className="flex items-center gap-2"><Checkbox /> Unchecked</label>
        <div className="flex items-center gap-3"><Switch checked onChange={() => {}} label="on" /><Switch checked={false} onChange={() => {}} label="off" /><Switch checked={false} mixed onChange={() => {}} label="mixed" /></div>
        <SegDemo />
      </div>
    </div>
    </>
  ) }],
});

entry({
  id: "menu",
  page: "main",
  title: "Menu",
  shows: ["Button", "Menu", "PointMenu"],
  demos: [{ state: "default", render: () => (
    <>
    <MenuDemo />
    </>
  ) }],
});

entry({
  id: "date-pickers-widgets-calendar",
  page: "main",
  title: "Date pickers (widgets/calendar)",
  shows: ["Button", "ButtonGroup", "Calendar", "DatePicker", "DateRangePicker"],
  demos: [{ state: "default", render: () => (
    <>
    <DateDemo />
    </>
  ) }],
});

entry({
  id: "input-bars-command-palette-auth-form",
  page: "main",
  title: "Input bars, command palette, auth form",
  shows: ["AuthForm", "Button", "Command", "CommandDialog", "CommandEmpty", "CommandGroup", "CommandInput", "CommandItem", "CommandList", "CommandShortcut", "Icon", "InputGroup", "InputGroupAddon", "InputGroupButton", "InputGroupInput", "InputGroupText", "Kbd", "PasswordInput", "Segmented", "TagInput"],
  demos: [{ state: "default", render: () => (
    <>
    <InputBarsDemo />
    </>
  ) }],
});

entry({
  id: "resizehandle-pageheader-sectioncard",
  page: "main",
  title: "ResizeHandle, PageHeader, SectionCard",
  shows: ["Button", "EmptyState", "PageHeader", "ResizeHandle", "SectionCard", "SettingRow", "Switch"],
  demos: [{ state: "default", render: () => (
    <>
    <ResizeDemo />
    </>
  ) }],
});

entry({
  id: "layout-resizablesidebar-appheader-page",
  page: "main",
  title: "Layout: ResizableSidebar + AppHeader + Page",
  shows: ["AppHeader", "AppShell", "Input", "NavItem", "Page", "ResizableSidebar", "Segmented", "SidebarHeader", "SidebarSection"],
  demos: [{ state: "default", render: () => (
    <>
    <ShellDemo />
    </>
  ) }],
});

entry({
  id: "markdown",
  page: "main",
  title: "Markdown",
  shows: ["Kbd", "Markdown"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="max-w-xl">
      <Markdown onApplyCode={() => {}} renderFilePath={(p) => <Kbd>{p}</Kbd>} onLinkClick={(_h, e) => e.preventDefault()}>{`# Heading\n\nSome **bold**, _italic_, \`inline code\` and a [link](https://example.com). Edit /home/alex/notes/todo.md now.\n\n- one\n- [x] done task\n\n> a quote\n\n\`\`\`ts\nconst x = 1;\n\`\`\`\n\n| a | b |\n|---|---|\n| 1 | 2 |\n`}</Markdown>
    </div>
    </>
  ) }],
});

entry({
  id: "form-kit",
  page: "main",
  title: "Form kit",
  shows: ["Breadcrumb", "Button", "DialogHost", "Field", "Input", "Kbd", "Popover", "PopoverContent", "PopoverTrigger", "Skeleton", "Spinner", "Textarea"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="flex max-w-sm flex-col gap-3">
      <Field label="Notes" required hint="Shown on the event"><Textarea autoGrow placeholder="Grows with content" /></Field>
      <Field label="Title" error="Required"><Input placeholder="Untitled" /></Field>
      <Field inline label="Sync every" hint="minutes"><Input type="number" defaultValue={15} /></Field>
      <div className="flex items-center gap-3"><Popover><PopoverTrigger asChild><Button variant="default">Popover</Button></PopoverTrigger><PopoverContent>Anchored panel</PopoverContent></Popover><Kbd>Ctrl K</Kbd><Spinner /></div>
      <Skeleton className="h-4 w-40" />
      <Breadcrumb items={[{ id: "/", label: "/", icon: "hard-drive" }, { id: "home", label: "home" }, { id: "alex", label: "alex" }, { id: "GitHub", label: "GitHub" }]} />
      <div className="flex gap-2"><Button onClick={() => confirm({ title: "Delete 3 files?", description: "They go to the trash.", confirmText: "Delete", danger: true })}>confirm()</Button><Button onClick={() => prompt({ title: "Rename", defaultValue: "notes.txt" })}>prompt()</Button></div>
      <DialogHost />
    </div>
    </>
  ) }],
});

entry({
  id: "table",
  page: "main",
  title: "Table",
  shows: ["SortHeader", "Table", "TableBody", "TableCell", "TableHead", "TableHeader", "TableRow"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="max-w-md overflow-hidden rounded-lg border border-border bg-card">
      <Table>
        <TableHeader><TableRow><TableHead><SortHeader direction="asc" onClick={() => {}}>Name</SortHeader></TableHead><TableHead><SortHeader onClick={() => {}}>Size</SortHeader></TableHead></TableRow></TableHeader>
        <TableBody>
          <TableRow interactive><TableCell>notes.txt</TableCell><TableCell>2 KB</TableCell></TableRow>
          <TableRow interactive selected><TableCell>photo.png</TableCell><TableCell>1.4 MB</TableCell></TableRow>
        </TableBody>
      </Table>
    </div>
    </>
  ) }],
});

entry({
  id: "scrollarea",
  page: "main",
  title: "ScrollArea",
  shows: ["ScrollArea"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="mb-3 flex items-start gap-3" data-test="sa-modes">
      <div className="w-40 rounded-lg border border-border bg-card"><ScrollArea className="h-24">{Array.from({ length: 10 }, (_, i) => <div key={i} className="px-3 py-1 text-sm">h-24 row {i}</div>)}</ScrollArea></div>
      <div className="w-40 rounded-lg border border-border bg-card"><ScrollArea style={{ maxHeight: 96 }}>{[1, 2].map((i) => <div key={i} className="px-3 py-1 text-sm">short {i}</div>)}</ScrollArea></div>
      <div className="flex h-24 w-40 flex-col rounded-lg border border-border bg-card"><ScrollArea className="min-h-0 flex-1">{Array.from({ length: 10 }, (_, i) => <div key={i} className="px-3 py-1 text-sm">flex-1 row {i}</div>)}</ScrollArea></div>
    </div>
    <div className="max-w-xs rounded-lg border border-border bg-card"><ScrollArea style={{ maxHeight: 200 }}>{Array.from({ length: 30 }, (_, i) => <div key={i} className="border-b border-border px-3 py-2 text-sm">Row {i + 1}</div>)}</ScrollArea></div>
    </>
  ) }],
});

entry({
  id: "sidebar-appshell",
  page: "main",
  title: "Sidebar / AppShell",
  shows: ["AppShell", "NavItem", "Sidebar", "SidebarFooter", "SidebarGroup", "SidebarHeader", "SidebarSection"],
  demos: [{ state: "default", render: () => (
    <>
    <div className="h-72 max-w-2xl overflow-hidden rounded-lg border border-border">
      <AppShell sidebar={
        <Sidebar>
          <SidebarHeader>Settings</SidebarHeader>
          <SidebarSection divider>
            <NavItem icon="house" active>Home</NavItem>
            <SidebarGroup icon="settings" label="Network" open>
              <NavItem icon="wifi">Wi-Fi</NavItem>
              <NavItem icon="cloud">VPN</NavItem>
            </SidebarGroup>
          </SidebarSection>
          <SidebarSection title="Recent" collapsible open onOpenChange={() => {}}>
            <NavItem icon="download">Downloads</NavItem>
          </SidebarSection>
          <SidebarFooter>Updated 10:42</SidebarFooter>
        </Sidebar>
      }>
        <div className="p-4 text-sm text-muted-foreground">Content area</div>
      </AppShell>
    </div>
    </>
  ) }],
});

entry({
  id: "dialog-sheet",
  page: "main",
  title: "Dialog / Sheet",
  shows: ["Button", "Dialog", "DialogContent", "DialogDescription", "DialogFooter", "DialogHeader", "DialogTitle", "DialogTrigger"],
  demos: [{ state: "default", render: () => (
    <>
    <DialogDemo />
    </>
  ) }],
});

entry({
  id: "icons",
  page: "main",
  title: "Icons",
  shows: ["Icon"],
  demos: [{ state: "default", render: () => (
    <>
    <p className="text-xs text-muted-foreground">{iconNames.length} icons</p>
    <div className="grid grid-cols-6 gap-2 text-xs text-muted-foreground sm:grid-cols-8">
      {iconNames.map((n) => (
        <div key={n} className="flex flex-col items-center gap-1 py-2"><Icon name={n} className="text-foreground" /><span className="truncate">{n}</span></div>
      ))}
    </div>
    </>
  ) }],
});

function Gallery() {
  return (
    <ThemeBar themes={THEMES}>
      {(theme, setTheme) => (
        <RegistryPage page="main" className="mx-auto max-w-3xl space-y-8 p-8" header={
          <div className="flex flex-wrap gap-1">
            {THEMES.map((t) => (
              <Button key={t} variant={t === theme ? "primary" : "default"} onClick={() => setTheme(t)}>{t}</Button>
            ))}
          </div>
        } />
      )}
    </ThemeBar>
  );
}

// The page, exported so the server-render check (scripts/check-ssr.mjs) can render it outside a browser.
export const GalleryPage = () => (
  <StrictMode><Gallery /></StrictMode>
);
// The live control registry, for checking it from the browser console (window.__controls()).
import { snapshotControls } from "../src/registry/registry";
(window as unknown as { __controls: typeof snapshotControls }).__controls = snapshotControls;
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);

function SettingsDemo() {
  const [v, setV] = useState(40);
  const [on, setOn] = useState(true);
  return (
    <Card className="w-[34rem]">
      <CardContent>
        <SettingRow label="Wi-Fi" hint="Home 72%"><StatusDot tone="good" label="connected" /><Switch checked={on} onChange={setOn} label="Wi-Fi" /></SettingRow>
        <SettingRow label="Volume" hint={`${v}%`} fill><Slider value={v} onChange={setV} label="Volume" /></SettingRow>
        <SettingRow label="Bluetooth" hint="Off"><StatusDot tone="neutral" label="off" /><StatusDot tone="warn" /><StatusDot tone="bad" /><StatusDot tone="info" /></SettingRow>
      </CardContent>
    </Card>
  );
}

function BadgeFilters() {
  const [on, setOn] = useState<Record<string, boolean>>({ Work: true, Home: false });
  return (
    <>
      {Object.entries(on).map(([k, v]) => (
        <Badge key={k} selected={v} onClick={() => setOn({ ...on, [k]: !v })}>{k}</Badge>
      ))}
    </>
  );
}

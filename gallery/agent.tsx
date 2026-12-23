import { entry, RegistryPage } from "./lib/registry";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import "./gallery.css";
import { AGENT_CARD_KINDS, AgentCards, SAMPLE_CARDS, type AgentCard, type AgentCardAction, type AgentCardKind, type AgentTask } from "../src/widgets/agent";
import { ChatLog, ChatMessage } from "../src/widgets/chat";
import { Markdown } from "../src/widgets/markdown";

// A reply in plain markdown: its lists are drawn with OutlineList (bullets, numbers, nesting, task-list items).
const LIST_REPLY = `Three things use most of the disk:

1. **Videos** in \`~/Videos\` (182 GB)
   - the screen recordings from OBS
   - two films
2. **GitHub** checkouts (96 GB)
3. The Nix store; clear old generations with \`sudo nix-collect-garbage --delete-older-than 14d\`

Before you clean up:

- [x] the backup ran last night
- [ ] move the recordings to \`/mnt/backup\``;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Every agent card kind in every state; the buttons work here (pretend answers), and the last press is shown. */
function App() {
  const [cards, setCards] = useState<AgentCard[]>(SAMPLE_CARDS);
  const [last, setLast] = useState<AgentCardAction | null>(null);
  const update = (id: string, f: (c: AgentCard) => AgentCard) => setCards((cs) => cs.map((c) => (c.id === id ? f(c) : c)));
  const onAction = async (a: AgentCardAction) => {
    setLast(a);
    await wait(500);
    if (a.type === "approve" || a.type === "deny") update(a.id, (c) => (c.kind === "approval" ? { ...c, state: a.type === "approve" ? "approved" : "denied", answeredVia: "here" } : c));
    if (a.type === "undo") update(a.id, (c) => (c.kind === "done" || c.kind === "action" ? { ...c, undone: true } : c));
    if (a.type === "check") {
      if (a.taskId === "b6") throw new Error("pretend: couldn't save"); // shows the rollback
      const set = (ts: AgentTask[]): AgentTask[] => ts.map((t) => (t.id === a.taskId ? { ...t, done: a.done, status: a.done ? "done" : t.status === "done" ? undefined : t.status } : { ...t, children: t.children && set(t.children) }));
      setCards((cs) => cs.map((c) => (c.kind === "tasks" && c.id === a.id ? { ...c, tasks: set(c.tasks) }
        : c.kind === "action" && c.card?.kind === "tasks" && c.card.id === a.id ? { ...c, card: { ...c.card, tasks: set(c.card.tasks) } } : c)));
    }
    if (a.type === "answer" && a.value === "restart-apps") update(a.id, (c) => (c.kind === "build" ? { ...c, appsRestarted: true } : c));
    if (a.type === "cancel") update(a.id, (c) => (c.kind === "progress" ? { ...c, state: "cancelled", detail: "Cancelled" } : c));
  };
  const kinds = Object.keys(AGENT_CARD_KINDS) as AgentCardKind[];
  // the chat demo's "add a task": the action card arrives running, then the agent sends it again done, with the task
  const demo = cards.find((c) => c.id === "ac-done")!;
  const [replay, setReplay] = useState<AgentCard>({ ...demo, id: "ac-demo", state: "running", card: undefined } as AgentCard);
  const steps = ["checking", "building", "switching", "restarting", "verifying"];
  const buildAt = (i: number, progress?: number): AgentCard => ({
    kind: "build", id: "build-demo", job: "demo", label: "Building the system", state: "running", startedAt: new Date().toISOString(),
    steps: steps.map((s, j) => ({ id: s, title: s[0].toUpperCase() + s.slice(1), status: j < i ? "done" : j === i ? "running" : "pending" })),
    ...(progress !== undefined ? { progress, detail: `${Math.round(progress * 17)}/17 built` } : {}),
  });
  const doneTrail = cards.find((c) => c.id === "br-done") as Extract<AgentCard, { kind: "browser" }>;
  const [trail, setTrail] = useState<AgentCard>(doneTrail);
  const runTrail = async () => {
    for (let i = 1; i <= doneTrail.steps.length; i++) {
      setTrail({ ...doneTrail, state: "running", steps: [...doneTrail.steps.slice(0, i - 1), { ...doneTrail.steps[i - 1], running: true }] });
      await wait(700);
    }
    setTrail(doneTrail);
  };
  const [build, setBuild] = useState<AgentCard>(() => cards.find((c) => c.id === "build-done")!);
  const runBuild = async () => {
    const t0 = new Date().toISOString();
    setBuild({ ...buildAt(0), startedAt: t0, state: "queued", position: 1 } as AgentCard);
    await wait(900);
    for (const [i, p] of [[0], [1, 0], [1, 0.3], [1, 0.7], [1, 1], [2], [3], [4]] as [number, number?][]) {
      setBuild({ ...buildAt(i, p), startedAt: t0 } as AgentCard);
      await wait(700);
    }
    setBuild({ ...cards.find((c) => c.id === "build-done")!, id: "build-demo", startedAt: t0, finishedAt: new Date().toISOString() } as AgentCard);
  };
  const run = async () => {
    setReplay({ ...demo, id: "ac-demo", state: "running", output: undefined, ms: undefined } as AgentCard);
    await wait(1800);
    setReplay({ ...demo, id: "ac-demo" });
  };
  return (
    <div className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <header className="space-y-1">
          <h1 className="text-lg font-medium">Agent cards</h1>
          <p className="text-sm text-muted-foreground">@chris/ui/agent · {kinds.length} kinds · {cards.length} examples. Buttons work (pretend answers).</p>
          <p className="font-mono text-xs text-muted-foreground">last action: {last ? JSON.stringify(last) : "none"}</p>
        </header>
        {kinds.map((k) => (
          <section key={k} className="space-y-2">
            <h2 className="text-xs uppercase tracking-wide text-muted-foreground">{k} <span className="normal-case tracking-normal">· {AGENT_CARD_KINDS[k]}</span></h2>
            <AgentCards cards={cards.filter((c) => c.kind === k)} onAction={onAction} />
          </section>
        ))}
      </div>
      <aside className="flex h-[40rem] min-w-0 flex-col border border-border lg:sticky lg:top-6">
        <h2 className="border-b border-border p-2 text-xs uppercase tracking-wide text-muted-foreground">In a conversation</h2>
        <ChatLog className="flex-1">
          <ChatMessage role="user">Split the test image into two partitions</ChatMessage>
          <ChatMessage role="assistant">
            Here's the plan. It erases /dev/loop0 (the 64 MB test image), so it needs your OK.
            <AgentCards className="mt-2" cards={cards.filter((c) => c.id === "ap-waiting")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Remind me to order the backup drive by Monday</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={[replay]} onAction={async (a) => { setLast(a); await wait(400); if (a.type === "undo") setReplay((c) => ({ ...c, undone: true }) as AgentCard); }} />
            Added it for Monday.{" "}
            <button type="button" className="text-xs text-muted-foreground underline" onClick={() => void run()}>replay</button>
          </ChatMessage>
          <ChatMessage role="user">Book the dentist for Friday at 10, 45 minutes</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-event")} onAction={onAction} />
            Booked; I'll remind you an hour before.
          </ChatMessage>
          <ChatMessage role="user">What's on this week?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ag-week")} onAction={onAction} />
            A light week: the dentist on Friday is the only thing away from home.
          </ChatMessage>
          <ChatMessage role="user">Are there research credits from Anthropic?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "src-search")} onAction={onAction} />
            Yes, two: AI for Science [2] for science work, and External Researcher Access [4] for safety research.
          </ChatMessage>
          <ChatMessage role="user">Open the researcher access form and see what it asks</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={[trail]} onAction={onAction} />
            It asks for your email, name, organization and a short research plan; four of the nine fields are required.{" "}
            <button type="button" className="text-xs text-muted-foreground underline" onClick={() => void runTrail()}>replay</button>
          </ChatMessage>
          <ChatMessage role="user">Put the report and the photos in this year's documents</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-copied")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Copy the holiday video to the backup drive</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-copying")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Bin the old notes and rename the beach photo</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-trashed" || c.id === "ac-renamed")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Is the agent running?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "svc-running")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Why didn't my calendar sync?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "svc-failed")} onAction={onAction} />
            The sync has been failing since yesterday: the calendar server turned down its password.
          </ChatMessage>
          <ChatMessage role="user">Restart ollama</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-restarted")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Is everything healthy?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "chk-system" || c.id === "chk-build")} onAction={onAction} />
            Mostly: the root disk is low on space, and two changes in ~/system aren't committed.
          </ChatMessage>
          <ChatMessage role="user">Make it the oasis theme</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-theme")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">What themes are there?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "act-themes")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Show me my usage</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-window" || c.id === "us-now")} onAction={onAction} />
            Work has used 87% of its week; Main has nearly all of its left.
          </ChatMessage>
          <ChatMessage role="user">Take a screenshot</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "md-shot")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Record this window</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "act-rec")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "md-video")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">What does that error say?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "qt-ocr")} onAction={onAction} />
            Something else is already using ollama's port.
          </ChatMessage>
          <ChatMessage role="user">Who should do the cards task?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "us-pick")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Hand it off</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-handoff" || c.id === "ac-handoff-agent")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">What drives do I have?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "drives")} onAction={onAction} />
            Both internal drives are healthy; the backup disk is a third full.
          </ChatMessage>
          <ChatMessage role="user">Mount the USB stick</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "ac-mount")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Any updates?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "build-upd")} onAction={onAction} />
            A NixOS point release is out; three apps are behind on the library and catch up when they're next changed.
          </ChatMessage>
          <ChatMessage role="user">What versions do I have?</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={cards.filter((c) => c.id === "build-gen")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">Build it</ChatMessage>
          <ChatMessage role="assistant">
            <AgentCards cards={[build]} onAction={async (a) => { setLast(a); await wait(400); if (a.type === "answer" && a.value === "restart-apps") setBuild((c) => ({ ...c, appsRestarted: true }) as AgentCard); }} />
            It's on generation 391.{" "}
            <button type="button" className="text-xs text-muted-foreground underline" onClick={() => void runBuild()}>replay</button>
          </ChatMessage>
          <ChatMessage role="user">What's left on the backup?</ChatMessage>
          <ChatMessage role="assistant">
            Two things are mine and one is yours. Restoring a file is overdue.
            <AgentCards className="mt-2" cards={cards.filter((c) => c.id === "tk-tree")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">What's filling the disk?</ChatMessage>
          <ChatMessage role="assistant">
            <Markdown>{LIST_REPLY}</Markdown>
          </ChatMessage>
          <ChatMessage role="user">The Wi-Fi keeps dropping</ChatMessage>
          <ChatMessage role="assistant">
            Try these in order.
            <AgentCards className="mt-2" cards={cards.filter((c) => c.id === "ls-wifi")} onAction={onAction} />
          </ChatMessage>
          <ChatMessage role="user">What's using space?</ChatMessage>
          <ChatMessage role="assistant">
            Videos is the biggest by far.
            <AgentCards className="mt-2" cards={cards.filter((c) => c.id === "ch-folders" || c.id === "show-bt")} onAction={onAction} />
          </ChatMessage>
        </ChatLog>
      </aside>
    </div>
  );
}

// The page, exported so the server-render check (scripts/check-ssr.mjs) can render it outside a browser.
entry({
  id: "agent",
  page: "agent",
  title: "Agent cards, chat and approvals",
  shows: ["AgentCards", "ChatLog", "ChatMessage", "Markdown"],
  demos: [{ state: "default", render: () => <App /> }],
});

export const GalleryPage = () => <RegistryPage page="agent" bare className="contents" />;
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);

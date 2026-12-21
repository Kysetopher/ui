// Example cards, one or more per kind and state: the gallery draws them and parse.test.ts checks they all pass.
// Taken from this machine's real tools (agentd, sys-*, fileop, settings). Plain data, only type imports.
import type { AgentCard } from "./types";

const inDays = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const inMinutes = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

const PLAN = `sys-partition: plan for /dev/loop0 · loop device (a disk image) · 64.0M
  ERASES everything on /dev/loop0, then a new gpt table:
    1  16.0M            linux  "first"
    2  rest (~48.0M)    linux  "second"
  runs: sfdisk --wipe always --wipe-partitions always /dev/loop0, with:
    label: gpt
    size=16MiB, type=L, name="first"
    type=L, name="second"
  (dry run: nothing changed)`;


/** A local day (n days from today) as "YYYY-MM-DD", or with a time "YYYY-MM-DDTHH:mm". */
const dayAt = (n: number, hm?: string) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return hm ? `${day}T${hm}` : day;
};

const MB = 1024 * 1024;
const GB = 1024 * MB;
const DRIVES: Extract<AgentCard, { kind: "drives" }>["drives"] = [
  { name: "nvme0n1", path: "/dev/nvme0n1", size: 512 * GB, model: "XPG GAMMIX S11 Pro", tran: "nvme", system: true, health: "good", healthNote: "41 °C · 10% worn · 1.1 years on", parts: [
    { name: "nvme0n1p1", path: "/dev/nvme0n1p1", size: 0.5 * GB, fstype: "vfat", label: "EFI", mounts: ["/boot"], used: 0.09 * GB },
    { name: "nvme0n1p2", path: "/dev/nvme0n1p2", size: 300 * GB, fstype: "ext4", label: "nixos", mounts: ["/", "/nix/store"], used: 184 * GB },
    { name: "nvme0n1p3", path: "/dev/nvme0n1p3", size: 16 * GB, fstype: "swap", mounts: [] },
    { name: "nvme0n1p4", path: "/dev/nvme0n1p4", size: 160 * GB, fstype: "ntfs", label: "SSD", mounts: ["/mnt/ssd", "/home/chris/GitHub"], used: 121 * GB },
  ] },
  { name: "sda", path: "/dev/sda", size: 1863 * GB, model: "ST2000DM008-2FR102", tran: "sata", health: "good", healthNote: "32 °C · 1.1 years on", parts: [
    { name: "sda1", path: "/dev/sda1", size: 1300 * GB, fstype: "ext4", label: "BACKUP", mounts: ["/mnt/backup"], used: 412 * GB },
    { name: "sda2", path: "/dev/sda2", size: 563 * GB, fstype: "ext4", label: "DOWNLOADS", mounts: ["/home/chris/Downloads"], used: 38 * GB },
  ] },
  { name: "sdb", path: "/dev/sdb", size: 58 * GB, model: "SanDisk Ultra", tran: "usb", removable: true, parts: [
    { name: "sdb1", path: "/dev/sdb1", size: 58 * GB, fstype: "vfat", label: "STICK", mounts: ["/run/media/chris/STICK"], used: 3.2 * GB },
  ] },
];

export const SAMPLE_CARDS: AgentCard[] = [
  { kind: "drives", id: "drives", drives: DRIVES },
  { kind: "action", id: "ac-copying", label: "Copying 1 item to ~/mnt/backup", state: "running", tool: "fileop",
    args: ["copy", "~/Videos/holiday.mkv", "/mnt/backup/videos"], progress: 0.42, detail: "1.4G of 3.3G · holiday.mkv" },
  { kind: "action", id: "ac-copied", label: "Copying", doneLabel: "Copied 2 items to Documents/2026", state: "done", tool: "fileop",
    args: ["copy", "~/Downloads/report.pdf", "~/Downloads/photos", "~/Documents/2026"], ms: 2300, auditId: "a-920", undo: "fileop undo 20261220-130317-ff73",
    card: { kind: "files", id: "ac-copied-f", files: [
      { path: "/home/chris/Documents/2026/report.pdf", kind: "file", size: 2.4 * MB, from: "/home/chris/Downloads/report.pdf" },
      { path: "/home/chris/Documents/2026/photos", kind: "folder", size: 812 * MB, from: "/home/chris/Downloads/photos" },
    ] } },
  { kind: "action", id: "ac-trashed", label: "Moving to the trash", doneLabel: "Moved old-notes.md to the trash", state: "done", tool: "fileop",
    args: ["trash", "~/Desktop/old-notes.md"], ms: 40, auditId: "a-921", undo: "fileop undo 20261220-130318-8f8e",
    card: { kind: "files", id: "ac-trashed-f", files: [{ path: "/home/chris/Desktop/old-notes.md", kind: "file", size: 3100, trashed: true }] } },
  { kind: "action", id: "ac-renamed", label: "Renaming", doneLabel: "Renamed IMG_2041.jpg to beach.jpg", state: "done", tool: "fileop",
    args: ["rename", "~/Pictures/IMG_2041.jpg", "beach.jpg"], ms: 12, auditId: "a-922", undo: "fileop undo 20261220-130318-07d2",
    card: { kind: "files", id: "ac-renamed-f", files: [{ path: "/home/chris/Pictures/beach.jpg", kind: "file", size: 4.1 * MB, from: "/home/chris/Pictures/IMG_2041.jpg" }] } },
  { kind: "action", id: "ac-mount", label: "Mounting /dev/sdb1", doneLabel: "Mounted STICK at /run/media/chris/STICK", state: "done", tool: "sys-mount",
    args: ["mount", "/dev/sdb1"], ms: 640, auditId: "a-911", undo: "sys-mount unmount /dev/sdb1",
    card: { kind: "drives", id: "ac-mount-d", focus: "/dev/sdb1", drives: [DRIVES[2]] } },
  { kind: "service", id: "svc-running", name: "agent", scope: "user", description: "the local agent's conversations", state: "running",
    since: inMinutes(-42), pid: 1544800, memory: 25.8 * MB, canRestart: true,
    logs: [
      { at: inMinutes(-42), text: "Started agent: the local agent's conversations." },
      { at: inMinutes(-42), text: "agent: /run/user/1000/agent.sock, model qwen3:8b, tools through agentd" },
    ] },
  { kind: "service", id: "svc-failed", name: "personal-calendar-sync", scope: "system", description: "calendar sync with the phone", state: "failed",
    since: inMinutes(-60 * 26), canRestart: true,
    logs: [
      { at: inMinutes(-60 * 26), text: "sync: fetching https://caldav.example.org/…" },
      { at: inMinutes(-60 * 26), text: "sync: 401 Unauthorized: the app password was revoked", level: "error" },
      { at: inMinutes(-60 * 26), text: "personal-calendar-sync.service: Main process exited, code=exited, status=1/FAILURE", level: "error" },
    ] },
  { kind: "action", id: "ac-restarted", label: "Restarting ollama", doneLabel: "Restarted ollama", state: "done", tool: "sys-service",
    args: ["restart", "ollama"], ms: 2100, auditId: "a-930",
    card: { kind: "service", id: "ac-restarted-s", name: "ollama", scope: "system", description: "Server for local large language models", state: "running",
      since: inMinutes(-0.1), pid: 1601, memory: 5.6 * 1024 * MB, logs: [{ at: inMinutes(-0.1), text: "Listening on 127.0.0.1:11434 (version 0.15.2)" }] } },
  { kind: "checks", id: "chk-system", title: "System check", checkedAt: inMinutes(0), checks: [
    { label: "/etc/nixos → ~/system/nixos", state: "pass", group: "System" },
    { label: "no failed system services", state: "pass", group: "System" },
    { label: "local model ready", detail: "Ollama, qwen3:8b", state: "pass", group: "System" },
    { label: "agentd gateway answering", detail: "115 tools", state: "pass", group: "System" },
    { label: "config loads with no errors", state: "pass", group: "Hyprland" },
    { label: "hyprtabs plugin loaded", state: "pass", group: "Hyprland" },
    { label: "top bar running", state: "pass", group: "Desktop" },
    { label: "2 uncommitted change(s) in ~/system", state: "warn", hint: "git -C ~/system status", group: "Repo" },
    { label: "pushed to GitHub", state: "pass", group: "Repo" },
  ] },
  { kind: "checks", id: "chk-build", title: "Build service check", checks: [
    { label: "Root disk space", detail: "15 GB free (14%)", state: "fail", hint: "sys-clean (old generations and caches)" },
    { label: "NTFS drive (~/GitHub)", detail: "mounted, 166 GB free (44%)", state: "pass" },
    { label: "System services", detail: "nothing failed", state: "pass" },
  ] },
  { kind: "checks", id: "chk-all-good", title: "Build service check", checks: [
    { label: "Root disk space", detail: "42 GB free (38%)", state: "pass" },
    { label: "System services", detail: "nothing failed", state: "pass" },
  ] },
  {
    kind: "approval", id: "ap-waiting", tool: "sys-partition", args: ["/dev/loop0", "--table", "gpt", "--part", "16M:linux:first", "--part", "rest:linux:second"],
    tier: "apply", reason: "You asked to split the test image into two partitions.", plan: PLAN, touches: ["disks"], by: "local agent",
    expiresAt: inMinutes(9.5), state: "waiting",
    layout: {
      before: { label: "/dev/loop0 · 64M", size: 64 * MB, parts: [{ name: "old", size: 64 * MB, fs: "ext4", erased: true }] },
      after: { size: 64 * MB, parts: [{ name: "first", size: 16 * MB, fs: "linux", isNew: true }, { name: "second", size: 47 * MB, fs: "linux", isNew: true }] },
    },
  },
  { kind: "approval", id: "ap-approved", tool: "sys-service", args: ["restart", "ollama"], tier: "apply", touches: ["services"], state: "approved", answeredVia: "notification",
    plan: "sys-service: restart the system service ollama (now active)\n  runs: systemctl --system restart ollama\n  (dry run: nothing changed)" },
  { kind: "approval", id: "ap-denied", tool: "shell", args: ["rm -r ~/Downloads/old"], tier: "apply", reason: "Clean up the old downloads folder.", state: "denied", answeredVia: "here" },
  { kind: "approval", id: "ap-expired", tool: "sysbuild", args: ["request", "--task", "603cc36d"], tier: "apply", touches: ["network"], state: "expired" },

  { kind: "result", id: "res-ok", tool: "sys-disks", ok: true, ms: 84, localOnly: true,
    output: "/dev/nvme0n1 · Samsung SSD 990 PRO 2TB · 1.8T · system disk\n  nvme0n1p1  1G  vfat  /boot\n  nvme0n1p2  1.2T  ext4  /\n  nvme0n1p3  600G  ntfs  /mnt/ssd\n/dev/sda · WD Elements · 4.5T · usb\n  sda1  4.5T  ext4  /mnt/backup\n/dev/loop0 · loop device (a disk image) · 64.0M\n  (no partitions)" },
  { kind: "result", id: "res-long", tool: "planner", args: ["ls", "--all"], ok: true, ms: 138,
    output: Array.from({ length: 40 }, (_, i) => `${(0x1a2b3c4d + i * 7919).toString(16).slice(0, 8)}  [${i % 3 ? " " : "x"}] Task ${i + 1}`).join("\n") },
  { kind: "result", id: "res-failed", tool: "sys-format", args: ["/dev/sda1", "--fs", "ext4"], ok: false, exit: 2,
    output: "sys-format: refused: /dev/sda1 is mounted (/mnt/backup): unmount it first (sys-mount unmount /dev/sda1); nothing was changed" },

  { kind: "done", id: "done-undo", summary: "Copied report.pdf to ~/Documents/2026", tool: "fileop", auditId: "a1b2c3", undo: "fileop undo 7f3e" },
  { kind: "done", id: "done-undone", summary: "Theme set to oasis", tool: "ui-theme", auditId: "d4e5f6", undo: "ui-theme mono", undone: true },
  { kind: "done", id: "done-final", summary: "Partitioned /dev/loop0 (gpt, 2 partitions)", tool: "sys-partition", auditId: "0a9b8c", undo: null },

  { kind: "table", id: "tbl-services", title: "Failed services", total: 3,
    columns: [{ key: "unit", label: "Service", mono: true }, { key: "scope", label: "Scope" }, { key: "since", label: "Since", align: "right" }],
    rows: [
      { unit: "personal-calendar-sync", scope: "user", since: "06:12" },
      { unit: "museum-scrape.timer", scope: "user", since: "yesterday" },
      { unit: "fwupd-refresh", scope: "system", since: "Dec 16" },
    ] },

  { kind: "status", id: "st-drive", title: "WD Elements", subtitle: "/dev/sda · usb", state: "healthy", tone: "good",
    facts: [{ label: "Size", value: "4.5T" }, { label: "Used", value: "61%" }, { label: "Mounted", value: "/mnt/backup" }, { label: "Temp", value: "41 °C" }] },
  { kind: "status", id: "st-service", title: "personal-calendar-sync", subtitle: "user service", state: "failed", tone: "bad",
    facts: [{ label: "Last run", value: "06:12" }, { label: "Exit", value: "1", tone: "bad" }, { label: "Reason", value: "museum site timed out" }] },

  { kind: "diff", id: "diff-theme", path: "~/.config/ui/theme", before: "theme = \"mono\"\naccent = \"none\"\n", after: "theme = \"oasis\"\naccent = \"none\"\n" },

  { kind: "question", id: "q-pick", question: "Which drive should I format?",
    choices: [{ id: "sdb", label: "/dev/sdb · SanDisk 32G", detail: "usb, not mounted" }, { id: "loop0", label: "/dev/loop0 · test image 64M", detail: "a disk image" }] },
  { kind: "question", id: "q-long", question: "The backup drive is 97% full and tonight's backup needs about 40G more.\nWhat should I do with the oldest snapshots?",
    choices: [{ id: "move", label: "Move the six oldest to the SSD", detail: "frees 52G; the SSD keeps 105G free" }, { id: "delete", label: "Delete snapshots older than a year", detail: "frees 61G, can't be undone" }, { id: "skip", label: "Skip tonight's backup" }] },
  { kind: "question", id: "q-free", question: "What should the new partition be called?", input: { placeholder: "A label, like backup" } },
  { kind: "question", id: "q-answered", question: "Which file system?", choices: [{ id: "ext4", label: "ext4" }, { id: "vfat", label: "FAT32" }], answer: "ext4" },

  { kind: "progress", id: "pr-build", title: "Building the system", state: "running", cancellable: true, detail: "nixos-rebuild: building agentd-root",
    steps: [
      { id: "1", title: "Export ~/system 1e2c414", status: "done" },
      { id: "2", title: "Build", status: "running", detail: "14 of 22 derivations" },
      { id: "3", title: "Check", status: "pending" },
      { id: "4", title: "Switch to generation 332", status: "pending" },
    ] },
  { kind: "progress", id: "pr-copy", title: "Copying photos to the backup drive", state: "running", value: 3.2, max: 7.5, detail: "3.2 of 7.5 GB" },
  { kind: "progress", id: "pr-failed", title: "Formatting /dev/sdb1", state: "failed", detail: "mkfs.ext4: device is busy" },

  { kind: "show", id: "show-bt", label: "Bluetooth settings", description: "Pair the headphones there", app: "settings", target: "bluetooth" },
  { kind: "show", id: "show-task", label: "Planner task 603cc36d", description: "Agent cards", app: "planner", target: "603cc36d" },

  { kind: "event", id: "ev-dentist", events: [
    { id: "d3cf444d", title: "Dentist", start: dayAt(6, "10:00"), end: dayAt(6, "10:45"), location: "Main St Dental", reminders: [60] },
  ] },
  { kind: "event", id: "ev-repeat", events: [
    { id: "7bacca1b", title: "Team call", start: dayAt(1, "09:30"), end: dayAt(1, "10:00"), repeat: "every week on mon, wed", reminders: [10] },
    { id: "24211485", title: "Mum visiting", start: dayAt(9), end: dayAt(11), allDay: true, detail: "Spare room ready by Friday" },
  ] },
  { kind: "agenda", id: "ag-week", title: "This week", from: dayAt(0), days: 7, entries: [
    { id: "7bacca1c", title: "meds", start: dayAt(0), allDay: true, repeat: "every day" },
    { id: "cabca10a", title: "Lunch with Sam", start: dayAt(0, "12:00"), end: dayAt(0, "13:00"), location: "Café Nero" },
    { id: "e5201198", title: "Try the new priority badges", start: dayAt(0, "17:00"), kind: "due" },
    { id: "7bacca1b", title: "Team call", start: dayAt(1, "09:30"), end: dayAt(1, "10:00"), repeat: "every week on mon, wed" },
    { id: "20fdcab2", title: "Tele health", start: dayAt(3, "14:00"), end: dayAt(3, "15:00") },
    { id: "b4", title: "Write the restic service", start: dayAt(3), kind: "due", allDay: true },
    { id: "d3cf444d", title: "Dentist", start: dayAt(6, "10:00"), end: dayAt(6, "10:45"), location: "Main St Dental" },
  ] },
  { kind: "agenda", id: "ag-empty", from: dayAt(1), days: 1, entries: [] },
  { kind: "updates", id: "build-upd", checkedAt: new Date(Date.now() - 20 * 60_000).toISOString(), upgrade: "offered", entries: [
    { group: "OS", name: "NixOS 26.11 channel", installed: "26.11.937", available: "26.11.3048", kind: "release", note: "security and bug fixes for 26.11" },
    { group: "Libraries", name: "Planner: @chris/ui", installed: "6b47e93", available: "5d3d335", kind: "commits", note: "2 library commits behind" },
    { group: "Libraries", name: "Job search: @chris/ui", installed: "1284aff", available: "5d3d335", kind: "commits", note: "25 library commits behind" },
    { group: "Libraries", name: "Browse: @chris/ui", installed: "11b97cd", available: "5d3d335", kind: "commits", note: "26 library commits behind" },
  ] },
  { kind: "updates", id: "build-upd-none", checkedAt: new Date().toISOString(), entries: [] },
  { kind: "generations", id: "build-gen", canRollBack: true, generations: [
    { number: 403, date: "2026-12-19 17:01", version: "26.11.937.dd3cfcafd316", current: true, tasks: [{ id: "3d469086", title: "Web search answer with sources card" }] },
    { number: 402, date: "2026-12-19 16:59", version: "26.11.937.dd3cfcafd316", tasks: [{ id: "3d469086", title: "Web search answer with sources card" }] },
    { number: 401, date: "2026-12-19 16:40", version: "26.11.937.dd3cfcafd316", tasks: [{ id: "5a291d88", title: "Assistant: every request run by a supervisor until done (shared context, specialist workers)" }] },
    { number: 400, date: "2026-12-19 16:36", version: "26.11.937.dd3cfcafd316", tasks: [{ id: "fb0ee7cc", title: "Event card and day agenda card" }] },
    { number: 396, date: "2026-12-19 16:18", version: "26.11.937.dd3cfcafd316" },
    { number: 361, date: "2026-12-12 09:02", version: "26.11.612.0c19a2b84e0a", booted: true, tasks: [{ id: "a1", title: "Upgrade to 26.11.937" }] },
    { number: 360, date: "2026-12-11 22:40", version: "26.11.612.0c19a2b84e0a" },
    { number: 359, date: "2026-12-11 21:15", version: "26.11.612.0c19a2b84e0a" },
    { number: 358, date: "2026-12-11 20:03", version: "26.11.612.0c19a2b84e0a" },
  ] },
  { kind: "sources", id: "src-search", query: "Anthropic research credits program", by: "gemini:gemini-3.8-flash", sources: [
    { title: "Anthropic's AI for Science Program", url: "https://support.claude.com/en/articles/11199177-anthropic-s-ai-for-science-program" },
    { title: "Introducing Anthropic's AI for Science Program", url: "https://www.anthropic.com/news/ai-for-science-program" },
    { title: "AI for Science Program Official Rules", url: "https://www.anthropic.com/ai-for-science-program-rules" },
    { title: "What is the External Researcher Access Program?", url: "https://support.claude.com/en/articles/9125743-what-is-the-external-researcher-access-program" },
  ], answer: "Two programs give API credits to researchers:\n\n- AI for Science: academic and nonprofit work in science.\n- External Researcher Access: AI safety and alignment research." },
  { kind: "browser", id: "br-done", state: "done", url: "https://support.claude.com/en/articles/9125743-what-is-the-external-researcher-access-program", title: "What is the External Researcher Access Program?", steps: [
    { id: "s1", tool: "browser_open", text: "Opened What is the External Researcher Access Program?", detail: "support.claude.com", ok: true },
    { id: "s2", tool: "browser_actions", text: "Read 80 links and buttons", ok: true },
    { id: "s3", tool: "browser_click", text: "Clicked Apply", ok: true },
    { id: "s4", tool: "browser_fields", text: "Read 9 form fields", detail: "4 required", ok: true },
    { id: "s5", tool: "browser_scroll", text: "Scroll", detail: "pass `to` (down/up/top/bottom) or `ref`", ok: false },
    { id: "s6", tool: "browser_scroll", text: "Scrolled to the bottom", ok: true },
  ] },
  { kind: "action", id: "ac-event", label: "Adding an event", doneLabel: "Added an event", state: "done", tool: "planner",
    args: ["event", "add", "Dentist", "--at", "fri 10:00", "--for", "45m", "--where", "Main St Dental", "--remind", "1h"], ms: 380, auditId: "a-903", undo: "planner undo a6898ee6",
    card: { kind: "event", id: "ac-event-ev", events: [{ id: "d3cf444d", title: "Dentist", start: dayAt(6, "10:00"), end: dayAt(6, "10:45"), location: "Main St Dental", reminders: [60] }] } },

  { kind: "build", id: "build-running", job: "ea722c2c", label: "Building the system", state: "running", startedAt: new Date(Date.now() - 74_000).toISOString(),
    steps: [
      { id: "checking", title: "Checking", status: "done" }, { id: "building", title: "Building", status: "running" },
      { id: "switching", title: "Switching", status: "pending" }, { id: "restarting", title: "Restarting", status: "pending" },
      { id: "verifying", title: "Verifying", status: "pending" },
    ], detail: "12/17 built", progress: 12 / 17 },
  { kind: "build", id: "build-done", job: "ac53f151", label: "Building the system", state: "done", doneLabel: "Switched to generation 391",
    startedAt: "2026-12-19T15:48:37Z", finishedAt: "2026-12-19T15:49:11Z", before: 390, generation: 391, canRollBack: true,
    steps: ["checking", "building", "switching", "restarting", "verifying"].map((s) => ({ id: s, title: s[0].toUpperCase() + s.slice(1), status: "done" as const })),
    result: "switched to generation 391 (~/system d5ea861); restarted: agent.service restarted",
    restarted: ["agent service"], apps: ["Planner"],
    tasks: [{ id: "42a0cb16", title: "Action cards: planner commands shown as what they do", status: "user check", statusDetail: "generation 391" }] },
  { kind: "build", id: "build-failed", job: "9b1f04aa", label: "Building the system", state: "failed", doneLabel: "Build failed: rolled back to generation 383",
    startedAt: "2026-12-19T10:02:00Z", finishedAt: "2026-12-19T10:03:12Z", before: 383, generation: 383, rolledBack: true,
    steps: [
      { id: "checking", title: "Checking", status: "done" }, { id: "building", title: "Building", status: "done" },
      { id: "switching", title: "Switching", status: "done" }, { id: "verifying", title: "Verifying", status: "failed" },
      { id: "rolling back", title: "Rolling back", status: "done" },
    ],
    result: "rolled back to generation 383: system map: 1 problem(s): bin/web-search: see: no heading starting 'Web search' in docs/local-agent.md" },

  { kind: "action", id: "ac-running", label: "Creating a task", doneLabel: "Created a task", state: "running", tool: "planner",
    args: ["add", "Renew the domain", "--due", "2026-12-23", "--priority", "0.75"] },
  { kind: "action", id: "ac-done", label: "Creating a task", doneLabel: "Created a task", state: "done", tool: "planner",
    args: ["add", "Order the backup drive", "--due", "2026-12-21", "--priority", "0.5"], output: "4c1e9a20-7f0b-4b3e-9a51-2d6f0c8e1b77\n", ms: 412,
    auditId: "a-901", undo: "planner rm 4c1e9a20",
    card: { kind: "tasks", id: "ac-done-task", tasks: [{ id: "4c1e9a20", title: "Order the backup drive", priority: 0.5, due: "2026-12-21" }] } },
  { kind: "action", id: "ac-edit", label: "Updating the task", doneLabel: "Updated the task", state: "done", tool: "planner",
    args: ["edit", "b4", "--due", "2026-12-22"], output: "b4  [ ] Write the restic service  due Tue Dec 22\n", ms: 288, auditId: "a-902", undo: null,
    card: { kind: "tasks", id: "ac-edit-task", tasks: [{ id: "b4", title: "Write the restic service", status: "in progress", working: true, assignee: "claude", priority: 0.75, due: "2026-12-22" }] } },
  { kind: "action", id: "ac-failed", label: "Checking off the task", failedLabel: "Couldn't check off the task", state: "failed", tool: "planner",
    args: ["done", "backup"], output: "planner: 'backup' matches 3 tasks: be more specific (an id)\n", exit: 1, ms: 190 },

  { kind: "tasks", id: "tk-one", tasks: [{ id: "e5201198", title: "Try the new priority badges in the planner", status: "user check", priority: 0.5, due: inDays(0), assignee: "chris" }] },
  { kind: "tasks", id: "tk-tree", title: "Backup drive plan", tasks: [
    { id: "b1", title: "Backup drive", children: [
      { id: "b2", title: "Check the drive's health", done: true, priority: 0.5, detail: "SMART: passed, 0 reallocated sectors" },
      { id: "b3", title: "Nightly snapshot", children: [
        { id: "b4", title: "Write the restic service", status: "in progress", working: true, assignee: "claude", priority: 0.75, due: inDays(1),
          run: { model: "claude-opus-5-5", account: "Kyser", surface: "thread", state: "working", since: new Date(Date.now() - 372e3).toISOString(), activity: [
            { kind: "command", text: "planner show b4" },
            { kind: "tool", text: "Reading nixos/modules/backup.nix" },
            { kind: "tool", text: "Editing nixos/modules/backup.nix" },
          ] } },
        { id: "b5", title: "Build it", status: "building", statusDetail: "14/22 built", assignee: "claude" },
        { id: "b6", title: "Restore one file to prove it works", priority: 1, due: inDays(-1), assignee: "chris" },
      ] },
      { id: "b7", title: "Move old photos off ~/Pictures", priority: 0.25, due: inDays(6) },
    ] },
  ] },
  { kind: "tasks", id: "tk-done", title: "Done this morning", readOnly: true, tasks: [
    { id: "d1", title: "Wi-Fi drops: power saving off", done: true },
    { id: "d2", title: "Planner: priority chevrons", done: true },
  ] },

  { kind: "list", id: "ls-wifi", title: "If the Wi-Fi drops again", ordered: true, items: [
    { text: "See whether the link is up at all", command: "nmcli device status" },
    { text: "Turn power saving off for the card", command: "sudo iw dev wlan0 set power_save off",
      detail: "It comes back on at the next boot unless it's set in the **NixOS** config." },
    { text: "Check the router", children: [
      { text: "Restart it from its page" },
      { text: "Or open its settings here", card: { kind: "show", id: "ls-wifi-show", label: "Network settings", app: "settings", target: "network" } },
    ] },
  ] },
  { kind: "list", id: "ls-disks", items: [
    { text: "**/** on the system disk", aside: "1.2 TB", children: [
      { text: "`~/Videos`", aside: "182 GB" },
      { text: "`~/GitHub`", aside: "96 GB" },
    ] },
    { text: "**/mnt/backup** on the WD Elements", aside: "4.5 TB",
      card: { kind: "status", id: "ls-disks-backup", title: "Backup drive", state: "mounted", tone: "good" } },
  ] },

  { kind: "chart", id: "ch-disk", title: "Backup drive use", chart: "line", yLabel: "Used (GB)",
    series: [{ id: "used", label: "Used", data: [["2026-12-12", 2510], ["2026-12-13", 2580], ["2026-12-14", 2575], ["2026-12-15", 2690], ["2026-12-16", 2710], ["2026-12-17", 2760], ["2026-12-18", 2790]].map(([x, y]) => ({ x: x as string, y: y as number })) }] },
  { kind: "chart", id: "ch-folders", title: "Largest folders in ~", chart: "bar", yLabel: "GB",
    series: [{ id: "size", data: [{ x: "Videos", y: 182 }, { x: "GitHub", y: 96 }, { x: "Downloads", y: 41 }, { x: ".cache", y: 23 }, { x: "Music", y: 12 }] }] },
];

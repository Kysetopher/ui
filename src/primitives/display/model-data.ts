// A model as plain data (one the agent can use, a Claude account, a local one) and what follows from it. JSON-safe,
// no React: safe on a server. ModelChip / ModelRow draw it; it is also the `model` kind of the ref system.
import type { DragRef } from "../../lib/drag-ref";
import { modelName } from "./task-data";

/** One allowance window (a day, a week, 5 hours): how much is used and when it resets. Same shape as the agent's. */
export type ModelWindow = {
  window: string;
  /** 0–100, when known. */
  pct?: number | null;
  used?: number;
  total?: number;
  unit?: string;
  /** ISO time. */
  resets?: string;
  /** The reset time is a guess (shown with ~). */
  estimated?: boolean;
};

/** A model, or where one runs for you (a usage surface: "claude:cli:kyser", "gemini:gemini-3.8-flash", "local"). */
export type ModelData = {
  /** Its id: a model id ("claude-opus-5-5", "qwen3:8b") or a usage surface. */
  id: string;
  /** The model's own id, when `id` is a surface. */
  model?: string | null;
  /** As shown (default: from the model id: "Opus 5.5", the last part of a long path). */
  name?: string | null;
  /** Who serves it ("anthropic", "groq", "google", "ollama"). */
  provider?: string | null;
  /** Where it runs, in a word or two ("local", "Groq", "CLI"). */
  where?: string | null;
  /** The account it runs on ("Kyser"). */
  account?: string | null;
  /** Runs on this machine: nothing leaves it. */
  local?: boolean;
  /** Can take work now; when not, `until` says when it can. */
  available?: boolean;
  until?: string | null;
  /** Its reading is old. */
  stale?: boolean;
  /** A line about it (why it's out, what it's good for). */
  note?: string | null;
  windows?: ModelWindow[];
  /** What's left as a figure ("38 left", "12 today"), for a cloud model with a daily count. */
  left?: string | null;
  /** What's left, 0…1 (the chip's gauge). */
  share?: number | null;
};

/** The model's name as shown: "Opus 5.5", or a long path's last part (hf.co/user/Name-GGUF:Q4 → Name-GGUF:Q4). */
export function modelLabel(m: ModelData): string {
  if (m.name) return m.name;
  const id = m.model || m.id;
  const named = modelName(id);
  return named && named !== id ? named : (id.split("/").pop() ?? id);
}

/** Where it runs and on what, in a line ("CLI · Kyser", "local"). */
export function modelWhere(m: ModelData): string {
  return [m.local ? "local" : m.where, m.account].filter(Boolean).join(" · ");
}

/** How full the fullest window is, 0–100 (null: none known). */
export function modelFullest(m: ModelData): number | null {
  const p = (m.windows ?? []).map((w) => w.pct).filter((x): x is number => typeof x === "number");
  return p.length ? Math.max(...p) : null;
}

/** A model as a drag ref (`model:<id> "<name>"`). */
export function modelRef(m: ModelData): DragRef {
  return { kind: "model", id: m.id, title: modelLabel(m), data: m };
}

/** A usage surface as `usage now --json` gives it (and Settings → Usage and the agent's usage card read it):
 *  "claude:cli:kyser", "claude:desktop:NoCap", "local:qwen3:8b", "groq:openai/gpt-oss-120b", "gemini:…". */
export type UsageSurfaceRecord = {
  surface: string;
  kind?: string;
  account?: string | null;
  org?: string | null;
  windows?: { window: string; used_pct?: number | null; pct?: number | null; resets?: string | null; estimated?: boolean; used?: number; total?: number; unit?: string }[];
  available?: boolean;
  until?: string | null;
  stale?: boolean;
  note?: string;
};

const PROVIDERS: Record<string, string> = { groq: "Groq", gemini: "Google", google: "Google", openrouter: "OpenRouter", cerebras: "Cerebras", mistral: "Mistral" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A usage surface as a model (its id stays the surface: the same `model:<surface>` everywhere). */
export function modelFromSurface(u: UsageSurfaceRecord): ModelData {
  const [head, a, ...rest] = u.surface.split(":");
  const windows = (u.windows ?? []).map((w) => ({ window: w.window, pct: w.pct ?? w.used_pct ?? null, used: w.used, total: w.total, unit: w.unit, resets: w.resets ?? undefined, estimated: w.estimated }));
  const common = { id: u.surface, available: u.available, until: u.until, stale: u.stale, note: u.note ?? null, windows };
  if (head === "claude")
    return { ...common, name: "Claude", provider: "anthropic", where: a === "cli" ? "CLI" : a === "desktop" ? "desktop app" : a ?? null, account: u.account ? cap(u.account) : rest[0] ? cap(rest[0]) : null };
  if (head === "local" || u.surface === "local") return { ...common, model: [a, ...rest].filter(Boolean).join(":") || null, provider: "ollama", local: true };
  return { ...common, model: [a, ...rest].join(":"), provider: head, where: PROVIDERS[head] ?? cap(head) };
}

/** A free cloud model as the agent counts it (`~/.local/state/agent/cloud-usage.json`, keyed "provider:model"). */
export type CloudModelRecord = { provider: string; model: string; limits?: { requests_per_day?: number | null; requests_left?: number | null; requests_full_at?: number | null } | null };

/** A cloud model with what's left of its day ("38 left", and the share for a gauge). */
export function modelFromCloud(m: CloudModelRecord): ModelData {
  const l = m.limits;
  const share = l?.requests_per_day && l.requests_left != null ? Math.max(0, Math.min(1, l.requests_left / l.requests_per_day)) : null;
  return {
    ...modelFromSurface({ surface: `${m.provider}:${m.model}` }),
    left: l?.requests_left != null ? `${l.requests_left} left` : null,
    share,
    available: l?.requests_left === 0 ? false : undefined,
    until: l?.requests_left === 0 && l.requests_full_at ? new Date(l.requests_full_at).toISOString() : null,
  };
}

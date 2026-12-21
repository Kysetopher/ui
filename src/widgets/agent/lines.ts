// Plain module (no "use client"): which cards are drawn as a line of text, for any code that lays cards out.
import type { AgentCard } from "./types";

/** The kinds drawn as a line of text rather than a card (an approval too: its plan unfolds under its line). A progress with steps is a card (its plan). */
export const isLine = (c: AgentCard) =>
  c.kind === "approval" || c.kind === "question" || c.kind === "result" || c.kind === "done" || c.kind === "action" || c.kind === "build" || c.kind === "event" || c.kind === "agenda" || c.kind === "sources" || c.kind === "browser" || c.kind === "updates" || c.kind === "generations" || c.kind === "drives" || c.kind === "service" || c.kind === "checks" || c.kind === "quote" || c.kind === "usage" || c.kind === "handoff" || c.kind === "status" || c.kind === "show" || c.kind === "tasks" || c.kind === "list" || (c.kind === "progress" && !c.steps?.length);

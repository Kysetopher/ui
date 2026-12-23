// A message in the inbox (`message` command): one thing said to a task or a session, and how it went. Plain data,
// JSON-safe: what `message show --json` gives. The `message` kind of the ref system draws it.
import type { DragRef } from "../../lib/drag-ref";

export type MessageState = "held" | "queued" | "delivered" | "failed";

export type MessageData = {
  /** 8 hex characters. */
  id: string;
  /** What was said (one line). */
  text: string;
  /** Who sent it ("owner", "claude", "planner", "handoff"). */
  from: string;
  /** Where it was sent: `task:ID`, `session:ID` or `thread:ACCOUNT`. */
  to: string;
  /** held: no way in yet (no session on the task, a desktop session); queued: its thread is mid-turn; delivered; failed. */
  state: MessageState;
  /** ISO time it was sent. */
  at?: string;
  /** How it was delivered ("typed into thread:kyser", "read by session:abcd1234"). */
  how?: string | null;
  /** Why it is still waiting, or why it failed. */
  note?: string | null;
};

/** Whether it still waits for someone. */
export const messageWaiting = (m: Pick<MessageData, "state">) => m.state === "held" || m.state === "queued";

/** A message as a drag ref (`message:<id> "<text>"`). */
export function messageRef(m: MessageData): DragRef {
  return { kind: "message", id: m.id, title: m.text.slice(0, 80), data: m };
}

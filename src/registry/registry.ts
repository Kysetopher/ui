// The live control registry: every mounted control announces what it is (role, name, state, the actions it offers and
// its help id) so an agent can read the screen as a tree instead of scraping pixels.
//
// Acting: a control is actionable only when it names the declared tool it runs (`tool`, a defineTool name in the
// app's help.ts). The tool's tier is the permission: agentd looks it up and gates the call; this store refuses any
// control without one ("not actionable"), so what is on screen is never mistaken for what an agent may do.
//
// Field values (task ca73bb63): a field may carry its `value`, but a snapshot leaves every value out unless the caller
// asks for them (the app's "values" allow, off by default), and a never-read field's value never leaves at all.
// Plain store, no React here: the hook that feeds it is use-control.ts.

export type ControlState = Record<string, boolean | string | number>;

export type ControlSpec = {
  role: string;
  name: string;
  helpId?: string;
  /** What an agent can do to it: "press" (button), "toggle" (switch). Only offered when `tool` is set. */
  actions?: string[];
  state?: ControlState;
  /** The declared tool (defineTool name in help.ts) this control runs. Without one the control is not actionable. */
  tool?: string;
  /** A field's current text. Left out of snapshots unless values are allowed; never sent when `neverRead`. */
  value?: string;
  /** The field holds something no agent may read (a password, a key): its value never leaves the page. */
  neverRead?: boolean;
};

export type ControlSnapshot = Omit<ControlSpec, "value"> & { id: string; value?: string; actionable?: false };

export type SnapshotOptions = {
  /** Include field values (the app's values allow). Never-read fields stay out regardless. Default false. */
  values?: boolean;
};

export type ActResult = { ok: true; control: ControlSnapshot | null } | { error: string };

const records = new Map<string, ControlSpec & { id: string }>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function copy(control: ControlSpec & { id: string }, options: SnapshotOptions): ControlSnapshot {
  const actionable = !!control.tool;
  return {
    id: control.id,
    role: control.role,
    name: control.name,
    ...(control.helpId !== undefined ? { helpId: control.helpId } : {}),
    ...(actionable && control.actions !== undefined ? { actions: [...control.actions] } : {}),
    ...(control.state !== undefined ? { state: { ...control.state } } : {}),
    ...(actionable ? { tool: control.tool } : { actionable: false as const }),
    ...(control.neverRead ? { neverRead: true } : {}),
    ...(options.values && !control.neverRead && control.value !== undefined ? { value: control.value } : {}),
  };
}

/** Add a control. A new id goes to the end of the tree; an existing id is replaced in place (keeps its position). */
export function registerControl(id: string, spec: ControlSpec): void {
  records.set(id, { id, ...spec });
  emit();
}

/** Remove a control when it unmounts. Unknown ids are ignored. */
export function unregisterControl(id: string): void {
  if (records.delete(id)) emit();
}

/** The tree as it is now, in mount order. Copies: changing them changes nothing. No field values unless asked. */
export function snapshotControls(options: SnapshotOptions = {}): ControlSnapshot[] {
  return [...records.values()].map((c) => copy(c, options));
}

/** Called when the tree changes (a control mounts, unmounts or changes state). Returns the unsubscribe. */
export function subscribeControls(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** How a control is pressed: the element carrying `data-control="<id>"` is clicked, so the app's own handler runs. */
export type Presser = (id: string) => boolean;

const domPresser: Presser = (id) => {
  if (typeof document === "undefined") return false;
  const el = document.querySelector<HTMLElement>(`[data-control="${CSS.escape(id)}"]`);
  if (!el) return false;
  el.click();
  return true;
};

/**
 * Run one action on one control, as if the person clicked it. Refused when the control is gone, names no declared
 * tool (not actionable), doesn't offer the action, or is disabled. Resolves with the control as it is afterwards
 * (after `settleMs`, so a switch shows its new state). The gate (agentd) has already checked the tool's tier.
 */
export async function actControl(id: string, action: string, press: Presser = domPresser, settleMs = 250): Promise<ActResult> {
  const control = records.get(id);
  if (!control) return { error: `no control ${JSON.stringify(id)} on screen (take a new snapshot)` };
  if (!control.tool) return { error: `"${control.name}" is not actionable: it runs no declared tool` };
  if (!(control.actions ?? []).includes(action))
    return { error: `"${control.name}" doesn't offer ${JSON.stringify(action)} (it offers: ${(control.actions ?? []).join(", ") || "nothing"})` };
  if (control.state?.disabled === true || control.state?.busy === true) return { error: `"${control.name}" is disabled right now` };
  if (!press(id)) return { error: `"${control.name}" isn't on the page (take a new snapshot)` };
  if (settleMs > 0) await new Promise((r) => setTimeout(r, settleMs));
  const after = records.get(id);
  return { ok: true, control: after ? copy(after, {}) : null };
}

// The live control registry: every mounted control announces what it is (role, name, state, the actions it offers and
// its help id) so an agent can read the screen as a tree instead of scraping pixels. Field values are not part of a
// control's record at all: the snapshot can't carry what the person typed (the privacy rule, task 2dc68412).
// Plain store, no React here: the hook that feeds it is use-control.ts.

export type ControlState = Record<string, boolean | string | number>;

export type ControlSpec = {
  role: string;
  name: string;
  helpId?: string;
  actions?: string[];
  state?: ControlState;
};

export type ControlSnapshot = ControlSpec & { id: string };

const records = new Map<string, ControlSnapshot>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function copy(control: ControlSnapshot): ControlSnapshot {
  return {
    id: control.id,
    role: control.role,
    name: control.name,
    ...(control.helpId !== undefined ? { helpId: control.helpId } : {}),
    ...(control.actions !== undefined ? { actions: [...control.actions] } : {}),
    ...(control.state !== undefined ? { state: { ...control.state } } : {}),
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

/** The tree as it is now, in mount order. Copies: changing them changes nothing. */
export function snapshotControls(): ControlSnapshot[] {
  return [...records.values()].map(copy);
}

/** Called when the tree changes (a control mounts, unmounts or changes state). Returns the unsubscribe. */
export function subscribeControls(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

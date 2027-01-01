// The page's half of the control snapshot socket (glasshost --controls NAME, docs/glasshost.md): the host asks through
// the window's event channel and the page answers through a command. One call in an app's root wires it:
//
//   useEffect(() => connectControls(listen, invoke), []);
//
// `listen` / `invoke` are the app's Tauri functions (glasshost's shim provides them), passed in so @chris/ui needs no
// Tauri dependency. The host decides what may be asked (the app's share and values allows); the page only answers.
import { actControl, snapshotControls } from "./registry";

type Unlisten = () => void;
type Listen = <T>(event: string, handler: (e: { payload: T }) => void) => Promise<Unlisten>;
type Invoke = (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;

/** A snapshot request: `{ id, values }`, or a bare id from a host older than the values allow. */
type SnapshotRequest = number | { id: number; values?: boolean };
type ActRequest = { id: number; control: string; action: string };

/** Answer the host's snapshot and act requests. Returns the cleanup (stop listening). */
export function connectControls(listen: Listen, invoke: Invoke): () => void {
  const offs: Promise<Unlisten>[] = [
    listen<SnapshotRequest>("controls-snapshot-request", (e) => {
      const req = typeof e.payload === "number" ? { id: e.payload } : e.payload;
      void invoke("controls_snapshot_reply", { id: req.id, tree: JSON.stringify(snapshotControls({ values: req.values === true })) });
    }),
    listen<ActRequest>("controls-act-request", (e) => {
      const { id, control, action } = e.payload;
      void actControl(String(control), String(action)).then((result) =>
        invoke("controls_act_reply", { id, result: JSON.stringify(result) }),
      );
    }),
  ];
  return () => {
    for (const off of offs) void off.then((f) => f());
  };
}

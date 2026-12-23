import { entry, RegistryPage } from "./lib/registry";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import "./gallery.css";
import { Icon, Segmented } from "../src";
import { Splash } from "../src/splash";
import { Clock, OnboardingFlow, PowerActions, PromptFlow, ScreenShell, type Prompt } from "../src/screens";

const FRAME = "h-[34rem] border border-border";
const NOON = new Date(2026, 11, 21, 9, 41);

/** A stand-in mark: ui is unbranded, the machine plugs its own logo into the slot. */
const Mark = () => <Icon name="lock" className="size-8 text-muted-foreground" />;

/** Pretends to be PAM: password "demo"; with two rounds it asks for a code ("123456") after the password. */
function LoginDemo() {
  const [rounds, setRounds] = useState<"1" | "2">("1");
  const [step, setStep] = useState<"password" | "code" | "checking" | "welcome">("password");
  const [messages, setMessages] = useState<Prompt[]>([]);
  const [log, setLog] = useState("");
  const [tries, setTries] = useState(0);

  const prompt: Prompt | null = step === "password" ? { kind: "secret", text: "Password:" } : step === "code" ? { kind: "visible", text: "Code:" } : null;
  const wait = (then: () => void) => { setStep("checking"); setTimeout(then, 700); };
  const respond = (a: string | null) => {
    setLog(`${step} → ${a === null ? "(read)" : "•".repeat(a.length)}`);
    if (step === "password")
      wait(() => {
        if (a !== "demo") { setMessages([{ kind: "error", text: "Wrong password. Try again." }]); setTries((t) => t + 1); return setStep("password"); }
        setMessages([]);
        if (rounds === "2") setStep("code");
        else setStep("welcome");
      });
    else if (step === "code")
      wait(() => (a === "123456" ? setStep("welcome") : (setMessages([{ kind: "error", text: "That code is not right." }]), setStep("code"))));
  };
  const reset = () => { setStep("password"); setMessages([]); setTries(0); setLog(""); };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <Segmented value={rounds} onChange={(v) => { setRounds(v as "1" | "2"); reset(); }} options={[{ value: "1", label: "Password" }, { value: "2", label: "Password + code" }]} />
        <span>Password is <code>demo</code>{rounds === "2" ? ", code 123456" : ""}. Enter sends, Esc clears.</span>
        {log && <span className="font-mono text-xs">{log} · wrong: {tries}</span>}
      </div>
      <div className={FRAME}>
        <ScreenShell
          background={<Splash name="bathymetry" />}
          logo={<Mark />}
          footerStart={<Clock now={NOON} />}
          footerEnd={<PowerActions actions={["restart", "poweroff"]} onAction={(a) => setLog(`power: ${a}`)} />}
        >
          <PromptFlow
            user="alex"
            prompt={prompt}
            busy={step === "checking"}
            messages={messages}
            onRespond={respond}
            welcome={step === "welcome" ? <><Icon name="check" className="size-6" /><p className="text-lg">Welcome, alex</p><button className="text-xs text-muted-foreground underline" onClick={reset}>again</button></> : undefined}
          />
        </ScreenShell>
      </div>
    </div>
  );
}

function OnboardingDemo() {
  const [harness, setHarness] = useState("");
  const [done, setDone] = useState(false);
  return (
    <div className={FRAME}>
      <ScreenShell logo={<Mark />} footerEnd={<PowerActions actions={["poweroff"]} onAction={() => {}} />}>
        {done ? (
          <p className="text-center text-lg">All set.</p>
        ) : (
          <OnboardingFlow
            onFinish={() => setDone(true)}
            steps={[
              { id: "welcome", title: "Welcome", content: <p className="text-sm text-muted-foreground">This takes a minute. You can change everything later.</p> },
              { id: "harness", title: "Pick an assistant", ready: !!harness, content: (
                <div className="flex flex-col gap-2">
                  <Segmented value={harness} onChange={setHarness} options={[{ value: "claude", label: "Claude" }, { value: "local", label: "Local model" }]} />
                  <p className="text-xs text-muted-foreground">{harness ? `Chosen: ${harness}` : "Choose one to go on."}</p>
                </div>
              ) },
              { id: "theme", title: "Look", skippable: true, content: <p className="text-sm text-muted-foreground">Dark and monochrome. Skip to keep it.</p> },
            ]}
          />
        )}
      </ScreenShell>
    </div>
  );
}

function App() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <h1 className="text-2xl font-semibold">@chris/ui/screens</h1>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Login (PromptFlow in a ScreenShell)</h2>
        <LoginDemo />
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">Onboarding (OnboardingFlow, 3 steps)</h2>
        <OnboardingDemo />
      </section>
    </div>
  );
}

entry({
  id: "screens",
  page: "screens",
  title: "Screens: login and onboarding",
  shows: ["Clock", "Icon", "OnboardingFlow", "PowerActions", "PromptFlow", "ScreenShell", "Segmented", "Splash"],
  demos: [{ state: "default", render: () => <App /> }],
});

export const GalleryPage = () => <RegistryPage page="screens" bare className="contents" />;
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);

import { entry, RegistryPage } from "./lib/registry";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "./gallery.css";
import { Button, Icon } from "../src";
import { AudioPlayer, AudioProvider, AudioScrubber, NowPlayingBar, TrackList, useTrack, type AudioTrack } from "../src/widgets/audio";

// Demo sounds made in the browser (no audio files in the repo): a few tones with a beat, one with a "glitch" to find.
async function synth(seconds: number, base: number, glitchAt?: number): Promise<string> {
  const rate = 22050;
  const ctx = new OfflineAudioContext(1, seconds * rate, rate);
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.connect(gain);
  for (let t = 0; t < seconds; t += 0.5) {
    osc.frequency.setValueAtTime(base * [1, 1.25, 1.5, 2][Math.floor(t * 2) % 4], t);
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.linearRampToValueAtTime(0.25 + 0.5 * Math.abs(Math.sin(t / 3)), t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.45);
  }
  osc.start();
  const buf = await ctx.startRendering();
  if (glitchAt !== undefined) {
    const d = buf.getChannelData(0);
    for (let i = Math.floor(glitchAt * rate); i < Math.floor((glitchAt + 0.03) * rate); i += 1) d[i] = i % 2 ? 0.98 : -0.98;
  }
  return URL.createObjectURL(new Blob([wav(buf)], { type: "audio/wav" }));
}

function wav(buf: AudioBuffer): ArrayBuffer {
  const d = buf.getChannelData(0);
  const out = new DataView(new ArrayBuffer(44 + d.length * 2));
  const s = (o: number, t: string) => [...t].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  s(0, "RIFF"); out.setUint32(4, 36 + d.length * 2, true); s(8, "WAVE"); s(12, "fmt ");
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * 2, true);
  out.setUint16(32, 2, true); out.setUint16(34, 16, true); s(36, "data"); out.setUint32(40, d.length * 2, true);
  d.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
  return out.buffer;
}

function TrackPageButton({ id }: { id: string }) {
  const t = useTrack(id);
  if (!t.exists) return null;
  return (
    <Button variant="primary" icon={t.playing ? "pause" : "play"} onClick={t.toggle}>
      {t.playing ? "Pause" : "Play"} “Low tide”
    </Button>
  );
}

function App({ initial }: { initial?: AudioTrack[] }) {
  const [tracks, setTracks] = useState<AudioTrack[] | null>(initial ?? null);
  const [demo, setDemo] = useState({ time: 42, duration: 180 });

  useEffect(() => {
    if (initial) return;
    Promise.all([synth(20, 220, 13.2), synth(16, 196), synth(24, 262), synth(12, 330)]).then(([a, b, c, d]) =>
      setTracks([
        { id: "low-tide", title: "Low tide", subtitle: "Demo tones", src: a, duration: 20 },
        { id: "harbour", title: "Harbour lights", subtitle: "Demo tones", src: b, duration: 16 },
        { id: "slow-current", title: "Slow current", subtitle: "Demo tones", src: c, duration: 24 },
        { id: "gulls", title: "Gulls", subtitle: "Demo tones", src: d, duration: 12 },
      ]),
    );
  }, []);

  const h = "pt-4 text-xs uppercase tracking-wide text-muted-foreground";
  if (!tracks) return <p className="p-6 text-sm text-muted-foreground">Making demo audio…</p>;
  return (
    <AudioProvider tracks={tracks}>
      <div className="flex h-screen flex-col">
        <div className="min-h-0 flex-1 overflow-auto">
          <div className="mx-auto max-w-3xl space-y-4 p-6">
            <h1 className="text-lg font-medium">@chris/ui/audio</h1>

            <h2 className={h}>AudioScrubber: line · bars · waveform (no sound, just the control)</h2>
            <AudioScrubber variant="line" {...demo} onSeek={(t) => setDemo((d) => ({ ...d, time: t }))} />
            <AudioScrubber variant="bars" seed="demo" {...demo} onSeek={(t) => setDemo((d) => ({ ...d, time: t }))} />
            <AudioScrubber variant="waveform" seed="demo" {...demo} onSeek={(t) => setDemo((d) => ({ ...d, time: t }))} />

            <h2 className={h}>AudioPlayer (one sound inline; starting one pauses the others)</h2>
            <AudioPlayer src={tracks[1].src} title="Voice note" subtitle="variant line" variant="line" />
            <AudioPlayer src={tracks[2].src} title="Recording" subtitle="variant bars (pattern)" variant="bars" />
            <AudioPlayer src={tracks[3].src} title="Recording" subtitle="variant bars, real peaks" variant="bars" real />
            <AudioPlayer src={tracks[0].src} title="Master, has a click at 0:13" subtitle="variant waveform: drag across to zoom" variant="waveform" />

            <h2 className={h}>AudioProvider + TrackList + NowPlayingBar</h2>
            <TrackList
              meta={(t) => (t.id === "gulls" ? "EN / ES" : undefined)}
              menu={(t) => [{ label: "Share", icon: "share-2", onSelect: () => navigator.clipboard?.writeText(t.title) }]}
              onOpen={() => {}}
            />
            <TrackPageButton id="low-tide" />
            <p className="flex items-center gap-2 text-xs text-muted-foreground"><Icon name="info" size="sm" /> Play a row: the bar below appears.</p>
          </div>
        </div>
        <NowPlayingBar
          real
          actions={
            <Button variant="ghost" size="icon" aria-label="Share">
              <Icon name="share-2" />
            </Button>
          }
        />
      </div>
    </AudioProvider>
  );
}

// The page, exported so the server-render check (scripts/check-ssr.mjs) can render it outside a browser.
entry({
  id: "audio",
  page: "audio",
  title: "Audio player",
  shows: ["AudioPlayer", "AudioProvider", "AudioScrubber", "Button", "Icon", "NowPlayingBar", "TrackList"],
  demos: [{ state: "default", render: (props) => <App {...props} /> }],
});

export const GalleryPage = (props: { initial?: AudioTrack[] }) => <RegistryPage page="audio" bare className="contents" props={props} />;
/** What the server-render check passes: tracks without sound (tones are made in the browser). */
export const ssrProps = {
  initial: ["Low tide", "Harbour lights", "Slow current", "Gulls"].map((title, i) => ({ id: `t${i}`, title, subtitle: "Demo tones", src: "", duration: 12 + 4 * i })),
};
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);

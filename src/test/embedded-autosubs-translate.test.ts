import { beforeAll, describe, expect, it } from "vitest";

// Flujo completo con mocks: solo hay subtítulo en inglés en el catálogo; el inglés NUNCA debe quedar a la vista.
const SRT = (lines: string[]) =>
  lines.map((t, i) => `${i + 1}\n00:00:${String(i * 2).padStart(2, "0")},000 --> 00:00:${String(i * 2 + 1).padStart(2, "0")},500\n${t}\n`).join("\n");

function setup(workerOk: boolean) {
  const store: Record<string, string> = {};
  const g = globalThis as Record<string, unknown>;
  g.window = g;
  g.localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => void (store[k] = String(v)),
    removeItem: (k: string) => void delete store[k],
  };
  g.document = { getElementById: () => ({}) };
  const managers: Array<{ tracks: any[]; selected: number; select(i: number): void; update(): void }> = [];
  g.CollateralSubtitles = {
    create: () => {
      const m = { tracks: [] as any[], selected: -1, select(i: number) { this.selected = i; }, update() {} };
      managers.push(m);
      return m;
    },
  };
  const english = ["Be a good girl", "Try to be patient", "I will come back", "Goodbye now", "See you soon"];
  g.fetch = async (url: string, opts?: { body?: string }) => {
    const u = String(url);
    if (u.includes("opensubtitles-v3.strem.io"))
      return new Response(JSON.stringify({ subtitles: [{ id: "1", lang: "eng", url: "https://subs5.strem.io/a.srt" }] }));
    if (u.includes("subs5.strem.io")) return new Response(SRT(english));
    if (u.endsWith("/translate")) {
      if (!workerOk) return new Response("{}", { status: 502 });
      const texts: string[] = JSON.parse(opts!.body!).texts;
      return new Response(JSON.stringify({ ok: true, translations: texts.map((t) => "ES " + t) }));
    }
    return new Response("fail", { status: 500 });
  };
  return { managers };
}

describe("subtítulos en inglés del catálogo → siempre español", () => {
  beforeAll(async () => {
    setup(true);
    await import("../../public/app/core/media/xe-auto-subs.mjs");
  });

  async function run(workerOk: boolean) {
    const { managers } = setup(workerOk);
    const api = (globalThis as any).XeAutoSubs;
    const video: any = { currentTime: 0, paused: false, captureStream: undefined };
    const seen: string[][] = [];
    const messages: string[] = [];
    await api.start(video, {
      cacheKey: "serie-" + workerOk + "::1",
      title: "Serie",
      imdbId: "tt1234567",
      isSeries: false,
      translateUrl: "https://w.example/translate",
      getCurrentTime: () => 0,
      onStatus: (m: string) => messages.push(m),
      onTrack: (t: any) => (seen.push(t.cues.map((c: any) => c.text)), true),
    });
    return { managers, seen, messages };
  }

  it("traduce con el Worker y muestra solo texto en español", async () => {
    const { managers, seen } = await run(true);
    expect(seen.length).toBe(1);
    expect(seen[0].every((t) => t.startsWith("ES "))).toBe(true);
    const track = managers[0].tracks[0];
    expect(track.lang).toBe("es");
    expect(track.cues.map((c: any) => c.text).some((t: string) => /^Be a good/.test(t))).toBe(false);
  });

  it("si no se puede traducir, no deja el inglés visible y lo avisa", async () => {
    const { managers, seen, messages } = await run(false);
    expect(seen.length).toBe(0);
    for (const m of managers) for (const t of m.tracks) expect(t.cues.length).toBe(0);
    expect(messages.join(" ")).toMatch(/No se pudo traducir/);
  });
});

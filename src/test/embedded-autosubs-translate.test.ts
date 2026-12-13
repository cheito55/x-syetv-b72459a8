import { beforeAll, describe, expect, it } from "vitest";

// Flujo completo con mocks: solo hay subtítulo en inglés en el catálogo; el inglés NUNCA debe quedar a la vista.
const SRT = (lines: string[]) =>
  lines
    .map(
      (t, i) =>
        `${i + 1}\n00:00:${String(i * 2).padStart(2, "0")},000 --> 00:00:${String(i * 2 + 1).padStart(2, "0")},500\n${t}\n`,
    )
    .join("\n");

function setup(workerOk: boolean) {
  const store: Record<string, string> = {};
  const g = globalThis as Record<string, unknown>;
  g["window"] = g;
  g["localStorage"] = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => void (store[k] = String(v)),
    removeItem: (k: string) => void delete store[k],
  };
  g["document"] = { getElementById: () => ({}) };
  const managers: Array<{
    tracks: any[];
    selected: number;
    ref: any[] | null;
    select(i: number): void;
    update(): void;
  }> = [];
  g["CollateralSubtitles"] = {
    create: () => {
      const m: any = { tracks: [] as any[], selected: -1, ref: null as any, update() {} };
      m.select = (i: number) => {
        m.selected = i;
        m.ref = m.tracks[i] && m.tracks[i].cues;
      };
      managers.push(m);
      return m;
    },
  };
  const english = (globalThis as any).__english || [
    "Be a good girl",
    "Try to be patient",
    "I will come back",
    "Goodbye now",
    "See you soon",
  ];
  g["fetch"] = async (url: string, opts?: { body?: string }) => {
    const u = String(url);
    if (u.includes("opensubtitles-v3.strem.io"))
      return new Response(
        JSON.stringify({
          subtitles: [{ id: "1", lang: "eng", url: "https://subs5.strem.io/a.srt" }],
        }),
      );
    if (u.includes("subs5.strem.io")) return new Response(SRT(english));
    if (u.endsWith("/translate")) {
      if (!workerOk) return new Response("{}", { status: 502 });
      const texts: string[] = JSON.parse(opts?.body ?? "{}").texts;
      ((globalThis as any).__batches ||= []).push(texts);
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

  async function run(workerOk: boolean, extra: Record<string, unknown> = {}) {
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
      ...extra,
    });
    return { managers, seen, messages };
  }

  it("traduce con el Worker y muestra solo texto en español", async () => {
    const { managers, seen } = await run(true);
    expect(seen.length).toBe(1);
    expect(seen[0]?.every((t) => t.startsWith("ES "))).toBe(true);
    const track = managers[0]?.tracks[0];
    expect(track.lang).toBe("es");
    expect(track.cues.map((c: any) => c.text).some((t: string) => /^Be a good/.test(t))).toBe(
      false,
    );
  });

  it("si no se puede traducir, no deja el inglés visible y lo avisa", async () => {
    const { managers, seen, messages } = await run(false);
    expect(seen.length).toBe(0);
    for (const m of managers) for (const t of m.tracks) expect(t.cues.length).toBe(0);
    expect(messages.join(" ")).toMatch(/No se pudo traducir/);
  });

  it("el reproductor ve las traducciones nuevas (mismo arreglo, modificado en el lugar)", async () => {
    (globalThis as any).__english = Array.from({ length: 40 }, (_, i) => "Line " + i);
    (globalThis as any).__batches = [];
    const { managers } = await run(true, { cacheKey: "inplace::1" });
    const m = managers[0];
    if (!m || !m.ref) throw new Error("No se recibió la pista traducida");
    expect(m.ref).toBe(m.tracks[0].cues);
    expect(m.ref.length).toBe(40);
    expect(m.ref.every((c: any) => c.text.startsWith("ES "))).toBe(true);
    delete (globalThis as any).__english;
  });

  it("traduce primero lo más cercano al punto actual del video", async () => {
    (globalThis as any).__english = Array.from({ length: 40 }, (_, i) => "Line " + i);
    (globalThis as any).__batches = [];
    await run(true, { cacheKey: "priority::1", getCurrentTime: () => 50 }); // la línea 25 empieza en 50 s
    const first = (globalThis as any).__batches[0] as string[];
    expect(first[0]).toBe("Line 25");
    delete (globalThis as any).__english;
  });

  it("descarta subtítulos de otro corte (duración que no encaja) y no muestra nada", async () => {
    const { seen, messages } = await run(true, { cacheKey: "dur::1", getDuration: () => 600 }); // sub dura ~10 s
    expect(seen.length).toBe(0);
    expect(messages.join(" ")).toMatch(/no coinciden con la duración/);
  });

  it("acepta el subtítulo cuando la duración encaja", async () => {
    const { seen } = await run(true, { cacheKey: "dur-ok::1", getDuration: () => 12 });
    expect(seen.length).toBe(1);
  });

  it("conserva traducciones parciales, descarta ecos idénticos en inglés y reintenta faltantes", async () => {
    const { managers } = setup(true);
    const origFetch = globalThis.fetch;
    let trCalls = 0;
    (globalThis as any).fetch = async (url: string, opts?: { body?: string }) => {
      const u = String(url);
      if (u.includes("opensubtitles-v3.strem.io"))
        return new Response(
          JSON.stringify({
            subtitles: [{ id: "1", lang: "eng", url: "https://subs5.strem.io/a.srt" }],
          }),
        );
      if (u.includes("subs5.strem.io"))
        return new Response(SRT(["Hello friend", "Come with me right now", "Stay right there"]));
      if (u.endsWith("/translate")) {
        trCalls++;
        const texts: string[] = JSON.parse(opts?.body ?? "{}").texts;
        if (trCalls === 1) {
          // Línea 0 bien traducida, línea 1 eco idéntico en inglés, línea 2 vacía
          return new Response(
            JSON.stringify({
              ok: false,
              translations: ["ES Hola amigo", texts[1], ""],
            }),
          );
        }
        return new Response(
          JSON.stringify({ ok: true, translations: texts.map((t) => "ES " + t) }),
        );
      }
      return origFetch(url, opts as RequestInit);
    };
    const api = (globalThis as any).XeAutoSubs;
    const video: any = { currentTime: 0, paused: false, captureStream: undefined };
    await api.start(video, {
      cacheKey: "partial-retry::1",
      title: "Serie",
      imdbId: "tt1234567",
      isSeries: false,
      translateUrl: "https://w.example/translate",
      getCurrentTime: () => 0,
      onTrack: () => true,
    });
    const cues = managers[0]?.tracks[0].cues.map((c: any) => c.text);
    expect(cues).toContain("ES Hola amigo");
    expect(cues).toContain("ES Come with me right now");
    expect(cues).toContain("ES Stay right there");
    expect(cues).not.toContain("Come with me right now");
  });
});

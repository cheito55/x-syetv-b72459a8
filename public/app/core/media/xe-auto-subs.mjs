/*
 * X-SyEtv - Subtítulos automáticos gratuitos para VOD/series (bajo demanda).
 * Capa 1 (instantánea, estilo YouTube): busca pistas .srt/.vtt gratuitas en
 *   OpenSubtitles v3 (catálogo sincronizado) usando IMDb ID (TMDB / Cinemeta),
 *   priorizando Español Latino / Español y traduciendo inglés por lotes si no hay español.
 * Capa 2 (respaldo local optimizado): si no hay subtítulos en catálogo, ejecuta
 *   Whisper tiny en el navegador (Transformers.js/ONNX cuantizado) con cortes VAD
 *   cortos (2.5–6.5 s) en lugar de bloques largos de 20 s.
 * Es opcional (apagado por defecto) y nunca interviene si el video ya trae pistas propias.
 */

const MODEL_ID = "onnx-community/whisper-tiny";
const MODEL_CACHE_PREFIX = "xsyetv-auto-subs-v6:";
const IMDB_CACHE_PREFIX = "xsyetv-imdb-v4:";
const LEGACY_CACHE_PREFIXES = ["xsyetv-auto-subs-v4:", "xsyetv-auto-subs-v3:", "xsyetv-auto-subs-v2:", "xsyetv-auto-subs-v1:", "xsyetv-imdb-v2:", "xsyetv-imdb-v1:"];
const IMDB_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SUBTITLE_CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const MIN_CHUNK_SECONDS = 1.6;
const TARGET_CHUNK_SECONDS = 4.5;
const MAX_CHUNK_SECONDS = 6.0;
const VAD_SPEECH_RMS = 0.0028;
const VAD_PAUSE_RMS = 0.0020;
const VAD_PAUSE_FRAMES = 2; // ~170ms de pausa natural
const PREROLL_FRAMES = 3; // ~250ms previos para no cortar el arranque tras una pausa
const MAX_SUBTITLE_BYTES = 2 * 1024 * 1024;
const TARGET_RATE = 16000;

const sessions = new WeakMap();
const resolvedMemoryCache = new Map();
let pipelinePromise = null;

function notify(state, message) {
  if (state && typeof state.onStatus === "function") {
    try {
      state.onStatus(message);
    } catch (_) {}
  }
}

// Las cachés de versiones anteriores pueden traer subtítulos o IMDb de otro título/corte: se borran una vez.
(function purgeLegacyCaches() {
  try {
    const doomed = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && LEGACY_CACHE_PREFIXES.some((p) => k.indexOf(p) === 0)) doomed.push(k);
    }
    doomed.forEach((k) => localStorage.removeItem(k));
  } catch (_) {}
})();

function cacheKey(value) {
  return MODEL_CACHE_PREFIX + encodeURIComponent(String(value || "vod").slice(0, 180));
}

function readCache(key) {
  try {
    const raw = localStorage.getItem(cacheKey(key));
    if (!raw) return { cues: [], complete: false, label: "", source: "" };
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.cues)) return { cues: [], complete: false, label: "", source: "" };
    const updated = Number(data.updated || 0);
    if (!updated || Date.now() - updated > SUBTITLE_CACHE_TTL_MS || updated > Date.now() + 60000) {
      try { localStorage.removeItem(cacheKey(key)); } catch (_) {}
      return { cues: [], complete: false, label: "", source: "" };
    }
    const cues = data.cues.filter((c) => c && Number.isFinite(Number(c.start)) && Number.isFinite(Number(c.end)) && Number(c.end) > Number(c.start) && typeof c.text === "string" && cleanText(c.text));
    return { cues, complete: !!data.complete, label: typeof data.label === "string" ? data.label : "", source: typeof data.source === "string" ? data.source : "" };
  } catch (_) {
    return { cues: [], complete: false, label: "", source: "" };
  }
}

function writeCache(state, complete) {
  if (
    !state ||
    !state.cacheId ||
    !state.track ||
    !Array.isArray(state.track.cues) ||
    !state.track.cues.length
  )
    return;
  try {
    let cues = state.track.cues.slice(-5000);
    const base = {
      version: 3,
      updated: Date.now(),
      complete: !!complete,
      label: state.track.label || "",
      source: state.track.source || "asr",
      cues,
    };
    try {
      localStorage.setItem(cacheKey(state.cacheId), JSON.stringify(base));
    } catch (_) {
      cues = cues.slice(-Math.max(100, Math.floor(cues.length * 0.65)));
      localStorage.setItem(
        cacheKey(state.cacheId),
        JSON.stringify({
          version: 3,
          updated: Date.now(),
          complete: false,
          label: base.label,
          source: base.source,
          cues,
        }),
      );
    }
  } catch (_) {
    /* El almacenamiento es una mejora; no debe afectar al video. */
  }
}

function readImdbCache(key) {
  if (!key) return "";
  try {
    const raw = localStorage.getItem(IMDB_CACHE_PREFIX + encodeURIComponent(key.slice(0, 140)));
    if (!raw) return "";
    const data = JSON.parse(raw);
    if (!data || !/^tt\d{5,12}$/.test(String(data.id || ""))) return "";
    if (Date.now() - Number(data.ts || 0) > IMDB_CACHE_TTL_MS) return "";
    return String(data.id);
  } catch (_) {
    return "";
  }
}

function writeImdbCache(key, imdbId) {
  if (!key || !/^tt\d{5,12}$/.test(String(imdbId || ""))) return;
  try {
    localStorage.setItem(
      IMDB_CACHE_PREFIX + encodeURIComponent(key.slice(0, 140)),
      JSON.stringify({ id: String(imdbId), ts: Date.now() }),
    );
  } catch (_) {}
}

function isAllowedCatalogUrl(rawUrl) {
  try {
    const str = String(rawUrl || "").trim();
    if (!str || /[\r\n]/.test(str)) return false;
    const u = new URL(str);
    if (u.protocol !== "https:" || u.username || u.password) return false;
    const host = String(u.hostname || "").toLowerCase();
    return (
      host === "opensubtitles-v3.strem.io" ||
      host === "v3-cinemeta.strem.io" ||
      /^subs\d*\.strem\.io$/.test(host) ||
      host === "dl.opensubtitles.org"
    );
  } catch (_) {
    return false;
  }
}

function cleanText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .replace(/<[^>]*>/g, "")
    .trim();
}

function cleanCueBlock(value) {
  return String(value || "")
    .replace(/<br\s*\/?>|\\N/gi, "\n")
    .replace(/<\/?[a-z][^<>]*>|<\d[\d:.]*>/gi, "")
    .replace(/\{\\[^}]*\}/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/[ \t]*\n\s*/g, "\n")
    .trim();
}

function parseSubTime(str) {
  if (!str) return 0;
  const m = String(str)
    .trim()
    .match(/(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?/);
  if (!m) return 0;
  const h = m[1] ? parseInt(m[1], 10) : 0;
  const mn = parseInt(m[2], 10) || 0;
  const sc = parseInt(m[3], 10) || 0;
  const ms = parseInt(m[4] ? (m[4] + "00").slice(0, 3) : "0", 10) || 0;
  return h * 3600 + mn * 60 + sc + ms / 1000;
}

function parseSubtitleText(text) {
  if (window.CollateralSubtitles && typeof window.CollateralSubtitles.parse === "function") {
    const parsed = window.CollateralSubtitles.parse(text);
    if (Array.isArray(parsed) && parsed.length) return parsed;
  }
  const cues = [];
  if (!text || typeof text !== "string") return cues;
  const norm = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/^\uFEFF?WEBVTT[^\n]*\n+/i, "");
  const blocks = norm.split(/\n\s*\n/);
  for (let b = 0; b < blocks.length; b++) {
    const lines = blocks[b].trim().split("\n");
    if (!lines.length) continue;
    let tIdx = -1;
    for (let l = 0; l < lines.length; l++) {
      if (lines[l].indexOf("-->") !== -1) {
        tIdx = l;
        break;
      }
    }
    if (tIdx === -1) continue;
    const parts = lines[tIdx].split("-->");
    if (parts.length < 2) continue;
    const start = parseSubTime(parts[0]);
    const end = parseSubTime(parts[1]);
    if (!(end > start)) continue;
    const cueText = cleanCueBlock(lines.slice(tIdx + 1).join("\n"));
    if (cueText) cues.push({ start, end, text: cueText });
  }
  return cues;
}

function normalizeTitle(v) {
  let s = String(v || "").toLowerCase();
  if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return s.replace(/[^a-z0-9]+/g, " ").trim();
}

function stripTitleNoise(raw) {
  return String(raw || "")
    .replace(/\((?:19|20)\d{2}\)|\[[^\]]+\]/g, " ")
    .replace(/\b(?:4k|uhd|hd|fhd|latino|castellano|subtitulado|dual|vose)\b/gi, " ")
    .replace(/[\s\-–_]+(?:T|S|Temp\.?|Temporada)\s*\d+\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchWithTimeout(url, options, ms) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), ms || 8000) : null;
  try {
    const opts = Object.assign({}, options || {});
    if (controller) opts.signal = controller.signal;
    return await fetch(url, opts);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchJsonSafe(url, ms) {
  if (!isAllowedCatalogUrl(url)) throw new Error("Origen no permitido");
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchWithTimeout(url, { method: "GET", mode: "cors" }, ms || 7500);
      if (res.status >= 400 && res.status < 500 && res.status !== 429) throw new Error("HTTP " + res.status);
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (/^HTTP 4(?!29)/.test(String(err && err.message))) break; // 404 etc.: reintentar no sirve
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 700));
    }
  }
  throw lastErr || new Error("Sin respuesta");
}

async function fetchTextSafe(url, ms) {
  if (!isAllowedCatalogUrl(url)) throw new Error("Origen de subtítulo no permitido");
  const res = await fetchWithTimeout(url, { method: "GET", mode: "cors" }, ms || 9000);
  if (!res.ok) throw new Error("HTTP " + res.status);
  const lenHeader = Number(res.headers && res.headers.get ? res.headers.get("content-length") : 0);
  if (lenHeader > MAX_SUBTITLE_BYTES) throw new Error("Subtítulo demasiado grande");
  const text = await res.text();
  if (!text || text.length > MAX_SUBTITLE_BYTES)
    throw new Error("Subtítulo inválido o excede límite");
  return text;
}

async function searchCinemetaImdb(query, kind, year) {
  const clean = stripTitleNoise(query);
  const wanted = normalizeTitle(clean);
  if (!wanted) return "";
  const type = kind === "series" ? "series" : "movie";
  const url = "https://v3-cinemeta.strem.io/catalog/" + type + "/top/search=" + encodeURIComponent(clean) + ".json";
  const data = await fetchJsonSafe(url, 6500);
  const metas = data && Array.isArray(data.metas) ? data.metas : [];
  const yearNum = /^\d{4}$/.test(String(year || "")) ? Number(year) : 0;
  const exact = [];
  for (let i = 0; i < metas.length; i++) {
    const m = metas[i] || {};
    const id = String(m.id || "").trim();
    if (!/^tt\d{5,12}$/.test(id)) continue;
    const names = [m.name, m.originalName].map(normalizeTitle).filter(Boolean);
    if (!names.includes(wanted)) continue;
    const ry = String(m.releaseInfo || m.year || "").slice(0, 4);
    const resultYear = /^\d{4}$/.test(ry) ? Number(ry) : 0;
    if (yearNum && resultYear && Math.abs(resultYear - yearNum) > 1) continue;
    exact.push({ id, year: resultYear });
  }
  if (!exact.length) return "";
  if (yearNum) {
    const yearMatches = exact.filter((item) => item.year && item.year === yearNum);
    if (yearMatches.length === 1) return yearMatches[0].id;
    if (yearMatches.length > 1 || exact.length > 1) return "";
  } else if (exact.length > 1) return "";
  return exact[0].id;
}

async function resolveImdbId(opts) {
  const direct = String(opts.imdbId || "").trim();
  if (/^tt\d{5,12}$/.test(direct)) return direct;

  const kind = opts.isSeries ? "series" : "movie";
  const year = /^\d{4}$/.test(String(opts.year || "")) ? String(opts.year) : "";
  const titleKey = stripTitleNoise(opts.originalTitle || opts.title || "");
  const metaCacheKey = kind + ":" + normalizeTitle(titleKey || opts.title || "") + ":" + year;
  const cachedImdb = readImdbCache(metaCacheKey);
  if (cachedImdb) return cachedImdb;

  if (typeof opts.resolveImdbId === "function") {
    try {
      const fromTmdb = String((await opts.resolveImdbId()) || "").trim();
      if (/^tt\d{5,12}$/.test(fromTmdb)) {
        writeImdbCache(metaCacheKey, fromTmdb);
        return fromTmdb;
      }
    } catch (_) {}
  }

  const queries = [opts.originalTitle, opts.title, opts.alias]
    .map(stripTitleNoise)
    .filter((q, idx, arr) => q && arr.indexOf(q) === idx);

  for (let i = 0; i < queries.length; i++) {
    try {
      const found = await searchCinemetaImdb(queries[i], kind, year);
      if (found) {
        writeImdbCache(metaCacheKey, found);
        return found;
      }
    } catch (_) {}
  }
  return "";
}

function scoreSubtitleCandidate(sub, opts) {
  if (!sub || typeof sub !== "object") return -1;
  const url = String(sub.url || "").trim();
  if (!isAllowedCatalogUrl(url)) return -1;
  const fileName = String(sub.subtitleFileName || sub.releaseName || "").toLowerCase();
  if (
    /\.(sub|idx|sup|rar|zip|7z)([?#]|$)/i.test(fileName) ||
    /\.(sub|idx|sup|rar|zip|7z)([?#]|$)/i.test(url)
  ) {
    return -1;
  }

  const lang = String(sub.lang || "")
    .toLowerCase()
    .replace(/_/g, "-");
  const rel = (String(sub.movieReleaseName || "") + " " + fileName).toLowerCase();
  let score = 0;

  if (/^(es-(419|mx|ar|co|pe|cl|lat)|esl|spl|latino)/.test(lang) || /\blatino\b/.test(rel)) {
    score = 320;
  } else if (/^(spa|spn|es|es-es|castellano|esp|spanish)$/.test(lang) || /^es-/.test(lang)) {
    score = 220;
  } else if (/^(eng|en|english)$/.test(lang)) {
    score = 80;
  } else {
    return -1;
  }

  if (/\.srt$/i.test(fileName) || /\.vtt$/i.test(fileName)) score += 25;
  if (/\b(web-?dl|webrip|bluray|bdrip|brrip|hdrip)\b/i.test(rel)) score += 15;
  if (/\b(cam|hdcam|ts|telesync|hc)\b/i.test(rel)) score -= 35;
  if (opts.isSeries && Number(sub.season) > 0 && Number(sub.episode) > 0) {
    if (Number(sub.season) === Number(opts.season) && Number(sub.episode) === Number(opts.episode))
      score += 20;
  }
  return score;
}

function candidateLabel(sub, index, isTranslatedFromEn) {
  const lang = String(sub.lang || "")
    .toLowerCase()
    .replace(/_/g, "-");
  const num = index > 0 ? " #" + (index + 1) : "";
  if (isTranslatedFromEn) return "Catálogo · Inglés → español" + num;
  if (/^(es-(419|mx|ar|co|pe|cl|lat)|esl|spl|latino)/.test(lang))
    return "Catálogo · Español Latino" + num;
  if (/^es-es|castellano/.test(lang)) return "Catálogo · Español" + num;
  return "Catálogo · Español" + num;
}

async function fetchCatalogCandidates(opts) {
  const imdbId = await resolveImdbId(opts);
  if (!imdbId) return [];
  const season = parseInt(opts.season, 10);
  const episode = parseInt(opts.episode, 10);
  if (opts.isSeries && (!(season > 0) || !(episode > 0))) return [];
  const endpoint = opts.isSeries
    ? "https://opensubtitles-v3.strem.io/subtitles/series/" +
      imdbId +
      ":" +
      season +
      ":" +
      episode +
      ".json"
    : "https://opensubtitles-v3.strem.io/subtitles/movie/" + imdbId + ".json";

  const data = await fetchJsonSafe(endpoint, 8000);
  const raw = data && Array.isArray(data.subtitles) ? data.subtitles : [];
  const scored = [];
  for (let i = 0; i < raw.length; i++) {
    const score = scoreSubtitleCandidate(raw[i], opts);
    if (score > 0) scored.push({ sub: raw[i], score });
  }
  scored.sort((a, b) => b.score - a.score);

  const spanish = scored.filter((item) => item.score >= 150);
  if (spanish.length)
    return spanish.slice(0, 3).map((item) => ({ sub: item.sub, isEnglish: false }));
  return scored.slice(0, 2).map((item) => ({ sub: item.sub, isEnglish: true }));
}

function seemsSpanish(text) {
  const sample = String(text || "").toLowerCase();
  if (!sample) return false;
  if (/[áéíóúñ¿¡]/i.test(sample)) return true;
  const matches = sample.match(
    /\b(que|para|pero|esta|est[aá]s|estoy|eres|somos|como|esto|hola|bueno|buena|gracias|porque|donde|cuando|quien|todos|tengo|tiene|quiero|quiere|puedo|pasa|hacer|ahora|nada|algo|muy|aqu[ií]|entonces|tambien|siempre|vamos|claro|listo|verdad|mira|oye|espera|perdon|dime|sabe|sabes|solo|bien)\b/g,
  );
  return !!(matches && matches.length >= 2);
}

function isWhisperHallucination(text) {
  const s = cleanText(text);
  if (!s || s.length < 2) return true;
  if (/^[\[\(].*[\]\)]$/.test(s)) return true;
  if (
    /^(music|musica|música|aplausos|applause|laughter|risas|silence|silencio|\.+|-+|♪+)$/i.test(s)
  )
    return true;
  if (/subt[ií]tulos (?:realizados|creados|por)|amara\.org|suscr[ií]bete/i.test(s)) return true;
  if (/^([^\w\s])\1*$/.test(s)) return true;
  return false;
}

function isValidTranslatedLine(original, translated) {
  const src = cleanText(original);
  const dst = cleanText(translated);
  if (!dst) return false;
  if (/MYMEMORY WARNING|QUOTA EXCEEDED|PLEASE SELECT TWO DISTINCT/i.test(dst)) return false;
  if (src.toLowerCase() !== dst.toLowerCase()) return true;
  if (/^[\d\s.,!?¿¡:;\x27"()\-♪]+$/.test(dst)) return true;
  if (seemsSpanish(dst)) return true;
  const words = dst.match(/[A-Za-z]{2,}/g) || [];
  if (words.length >= 2) return false;
  return true;
}

let deadArgosUntil = 0;

async function translateToSpanish(text, sourceLang) {
  const clean = String(text || "").trim();
  if (!clean) return { text: clean, translated: false };
  const sl = sourceLang || "auto";
  try {
    const url =
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
      encodeURIComponent(sl) +
      "&tl=es&dt=t&q=" +
      encodeURIComponent(clean);
    const response = await fetchWithTimeout(url, { method: "GET", mode: "cors" }, 6000);
    if (response.ok) {
      const data = await response.json();
      const translated =
        Array.isArray(data) && Array.isArray(data[0])
          ? data[0]
              .map((row) => (row && row[0]) || "")
              .join("")
              .trim()
          : "";
      if (translated && isValidTranslatedLine(clean, translated)) {
        return { text: translated, translated: true };
      }
    }
  } catch (_) {}
  if (Date.now() > deadArgosUntil) {
    try {
      const response = await fetchWithTimeout(
        "https://translate.argosopentech.com/translate",
        {
          method: "POST",
          mode: "cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ q: clean, source: sl === "en" ? "en" : "auto", target: "es", format: "text" }),
        },
        3500,
      );
      if (response.ok) {
        const data = await response.json();
        if (data && data.translatedText && isValidTranslatedLine(clean, data.translatedText)) {
          return { text: String(data.translatedText), translated: true };
        }
      } else {
        deadArgosUntil = Date.now() + 180000;
      }
    } catch (_) {
      deadArgosUntil = Date.now() + 180000;
    }
  }
  try {
    const mmUrl =
      "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(clean.slice(0, 480)) + "&langpair=en|es";
    const response = await fetchWithTimeout(mmUrl, { method: "GET", mode: "cors" }, 5500);
    if (response.ok) {
      const data = await response.json();
      const tr = data && data.responseData && data.responseData.translatedText;
      if (tr && isValidTranslatedLine(clean, tr)) {
        return { text: String(tr).trim(), translated: true };
      }
    }
  } catch (_) {}
  return { text: clean, translated: false };
}

// Traducción por el Worker propio (POST /translate): evita CORS/límites de los servicios públicos desde la TV.
let workerTranslateUrl = "";

async function translateViaWorker(originals) {
  if (!workerTranslateUrl || !originals.length) return null;
  try {
    const texts = originals.map((t) => String(t || "").replace(/\s*\n+\s*/g, " / ").trim());
    if (texts.some((t) => !t)) return null;
    const res = await fetchWithTimeout(
      workerTranslateUrl,
      {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ texts }),
      },
      12000,
    );
    if (!res.ok) return null;
    const data = await res.json();
    const list = data && Array.isArray(data.translations) ? data.translations : null;
    if (!list || list.length !== texts.length) return null;
    let okCount = 0;
    const mapped = list.map((raw, idx) => {
      const restored = String(raw || "").replace(/\s*\/\s*/g, "\n").trim();
      if (restored && isValidTranslatedLine(originals[idx], restored)) {
        okCount++;
        return restored;
      }
      return "";
    });
    return okCount > 0 ? mapped : null;
  } catch (_) {
    return null;
  }
}

async function translateBatchItems(cuesSlice) {
  if (!cuesSlice.length) return { translated: 0, total: 0 };
  const originals = cuesSlice.map((cue) => String(cue.text || ""));
  let translated = 0;
  const missingIndices = [];

  const viaWorker = await translateViaWorker(originals);
  if (viaWorker) {
    for (let i = 0; i < cuesSlice.length; i++) {
      if (viaWorker[i]) {
        cuesSlice[i].text = viaWorker[i];
        cuesSlice[i]._translatedToSpanish = true;
        translated++;
      } else {
        cuesSlice[i]._translatedToSpanish = false;
        missingIndices.push(i);
      }
    }
    if (!missingIndices.length) return { translated, total: cuesSlice.length };
  } else {
    for (let i = 0; i < cuesSlice.length; i++) {
      cuesSlice[i]._translatedToSpanish = false;
      missingIndices.push(i);
    }
  }

  const pendingTexts = missingIndices.map((idx) => originals[idx]);
  const joined = pendingTexts.map((text, pos) => "[[" + pos + "]] " + text.replace(/\n+/g, " / ")).join("\n");
  const res = await translateToSpanish(joined);
  const mapped = new Map();
  if (res.translated && res.text) {
    let malformed = false;
    for (const line of String(res.text).split(/\r?\n/)) {
      const marker = line.match(/^\s*\[\[\s*(\d+)\s*\]\]\s*(.*)$/);
      if (marker) {
        const pos = Number(marker[1]);
        if (pos < 0 || pos >= pendingTexts.length || mapped.has(pos)) {
          malformed = true;
          break;
        }
        mapped.set(pos, marker[2].trim());
      } else if (line.trim()) {
        malformed = true;
        break;
      }
    }
    if (malformed || !mapped.size) mapped.clear();
  }

  const stillMissing = [];
  for (let p = 0; p < missingIndices.length; p++) {
    const origIdx = missingIndices[p];
    const candidate = mapped.get(p) ? mapped.get(p).replace(/\s*\/\s*/g, "\n").trim() : "";
    if (candidate && isValidTranslatedLine(originals[origIdx], candidate)) {
      cuesSlice[origIdx].text = candidate;
      cuesSlice[origIdx]._translatedToSpanish = true;
      translated++;
    } else {
      stillMissing.push(origIdx);
    }
  }

  // Rescate en pequeños grupos paralelos (máx. 3) para no bloquear minutos enteros en cola
  for (let offset = 0; offset < stillMissing.length; offset += 3) {
    const chunk = stillMissing.slice(offset, offset + 3);
    await Promise.all(
      chunk.map(async (origIdx) => {
        const single = await translateToSpanish(originals[origIdx], "en");
        const value = single && single.translated ? cleanCueBlock(single.text) : "";
        if (value && isValidTranslatedLine(originals[origIdx], value)) {
          cuesSlice[origIdx].text = value;
          cuesSlice[origIdx]._translatedToSpanish = true;
          translated++;
        } else {
          cuesSlice[origIdx]._translatedToSpanish = false;
        }
      }),
    );
  }
  return { translated, total: cuesSlice.length };
}

// ¿Las marcas de tiempo del subtítulo encajan con la duración del video? Un archivo de otro corte
// (con recap, comerciales o más minutos) termina mucho después/antes y se vería desfasado.
function mediaDuration(video, opts) {
  let d = 0;
  try { if (opts && typeof opts.getDuration === "function") d = Number(opts.getDuration()) || 0; } catch (_) {}
  if (!(d > 0) && video) d = Number(video.duration) || 0;
  return Number.isFinite(d) && d > 0 ? d : 0;
}

function subtitleFitsDuration(cues, duration) {
  if (!duration || duration < 300 || !cues || !cues.length) return null; // sin dato: no se descarta
  let last = 0;
  for (const cue of cues) if (cue.end > last) last = cue.end;
  const ratio = last / duration;
  return ratio >= 0.6 && ratio <= 1.08;
}

function playbackNow(state) {
  return typeof state.getCurrentTime === "function"
    ? Number(state.getCurrentTime()) || 0
    : Number(state.video && state.video.currentTime) || 0;
}

// Traduce SIEMPRE una ventana móvil desde el punto actual del video (recalculada en cada lote,
// así sigue al usuario si avanza/retrocede) y reintenta fallos temporales sin dejar huecos de minutos.
// track.cues es UN solo arreglo mutado en el lugar: el reproductor conserva esa referencia.
async function progressiveTranslateEnglishTrack(state, track, englishCues) {
  const source = Array.isArray(englishCues) && englishCues.length ? englishCues : track && track.cues;
  if (!state || !state.active || !track || !Array.isArray(source) || !source.length) return;
  const MAX_RETRIES = 3;
  const sourceCues = source
    .map((cue) => ({
      start: cue.start,
      end: cue.end,
      text: String(cue.text || ""),
      done: false,
      attempts: 0,
      retryAt: 0,
    }))
    .sort((a, b) => a.start - b.start);
  const live = Array.isArray(track.cues) ? track.cues : (track.cues = []);
  live.length = 0;
  let translatedCount = 0;
  let consecutiveEmptyRounds = 0;

  const pickBatch = () => {
    const now = playbackNow(state);
    const nowMs = Date.now();
    const limit = translatedCount === 0 ? 8 : (workerTranslateUrl ? 12 : 8);
    // 1) Prioriza lo que viene desde 2s atrás hacia adelante para ir siempre por delante del audio
    let from = sourceCues.findIndex((cue) => !cue.done && cue.retryAt <= nowMs && cue.end >= now);
    if (from < 0) from = sourceCues.findIndex((cue) => !cue.done && cue.retryAt <= nowMs);
    if (from < 0) return [];
    const batch = [];
    for (let k = 0; k < sourceCues.length && batch.length < limit; k++) {
      const cue = sourceCues[(from + k) % sourceCues.length];
      if (!cue.done && cue.retryAt <= nowMs) batch.push(cue);
    }
    return batch;
  };

  while (state.active) {
    let batch = pickBatch();
    if (!batch.length) {
      const pending = sourceCues.filter((cue) => !cue.done);
      if (!pending.length) break;
      const waitMs = Math.max(80, Math.min(500, Math.min(...pending.map((c) => c.retryAt)) - Date.now()));
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      batch = pickBatch();
      if (!batch.length) continue;
    }

    const slice = batch.map((cue) => ({ start: cue.start, end: cue.end, text: cue.text }));
    try {
      await translateBatchItems(slice);
    } catch (_) {}

    let added = 0;
    for (let k = 0; k < batch.length; k++) {
      if (slice[k]._translatedToSpanish && cleanText(slice[k].text)) {
        batch[k].done = true;
        live.push({ start: batch[k].start, end: batch[k].end, text: slice[k].text });
        translatedCount++;
        added++;
      } else {
        batch[k].attempts += 1;
        if (batch[k].attempts >= MAX_RETRIES) {
          batch[k].done = true;
        } else {
          batch[k].retryAt = Date.now() + (translatedCount === 0 ? 150 : 900 * batch[k].attempts);
        }
      }
    }

    if (added) {
      consecutiveEmptyRounds = 0;
      live.sort((a, b) => a.start - b.start);
      track.lang = "es";
      track.source = "catalog-translated";
      track.label = "Catálogo · Español (traduciendo…)";
      if (typeof state.revealTrack === "function" && state.revealTrack() === false) return;
      if (state.manager && typeof state.manager.update === "function") state.manager.update(playbackNow(state));
    } else {
      consecutiveEmptyRounds++;
      if (translatedCount === 0 && consecutiveEmptyRounds >= 2) break;
      if (consecutiveEmptyRounds >= 5) break;
    }

    await new Promise((resolve) => setTimeout(resolve, added ? 80 : 180));
  }

  if (!state.active) return;
  if (translatedCount) {
    const complete = translatedCount === sourceCues.length;
    track.label = complete ? "Catálogo · Español (traducido)" : "Catálogo · Español (traducción parcial)";
    track.lang = "es";
    track.source = "catalog-translated";
    if (state.manager && typeof state.manager.update === "function") state.manager.update(playbackNow(state));
    if (complete) writeCache(state, true);
  } else {
    live.length = 0; // nunca se deja el inglés sin traducir a la vista
    track.label = "Catálogo · Español (sin traducción)";
    track.lang = "es";
    track.source = "catalog";
    notify(state, "No se pudo traducir el subtítulo al español en este momento.");
  }
}

function attachTrack(video, state, cached, options) {
  const layer =
    document.getElementById("subtitle-layer") || document.getElementById("player-subtitles");
  if (!window.CollateralSubtitles || !layer)
    throw new Error("El reproductor no permite mostrar pistas externas.");
  if (options && typeof options.attachTracks === "function") {
    state.manager = options.attachTracks();
  } else if (video._captions && typeof video._captions.select === "function") {
    state.manager = video._captions;
    if (typeof state.manager.setGetCurrentTime === "function" && options && typeof options.getCurrentTime === "function") {
      state.manager.setGetCurrentTime(options.getCurrentTime);
    }
  } else {
    state.manager = window.CollateralSubtitles.create(video, layer, [], {
      getCurrentTime: options && options.getCurrentTime,
      onStatus: options && options.onStatus,
    });
    video._captions = state.manager;
    state.manager._selected = -1;
    const originalSelect = state.manager.select;
    state.manager.select = function (index) {
      state.manager._selected = Number(index);
      return originalSelect(index);
    };
  }
  const tracks = state.manager.tracks || (state.manager.tracks = []);
  let existingIndex = -1;
  for (let i = 0; i < tracks.length; i++) {
    if (
      tracks[i] &&
      tracks[i].generated &&
      tracks[i].cacheId === state.cacheId &&
      !tracks[i].catalogAlt
    ) {
      existingIndex = i;
      break;
    }
  }
  if (existingIndex >= 0) {
    state.track = tracks[existingIndex];
    state.track.cues = cached.cues || [];
    if (cached.label) state.track.label = cached.label;
    if (cached.source) state.track.source = cached.source;
    state.track._index = existingIndex;
  } else {
    state.track = {
      generated: true,
      cacheId: state.cacheId,
      lang: "es",
      label: cached.label || "Automáticos (voz → español)",
      source: cached.source || "asr",
      format: "vtt",
      cues: cached.cues || [],
      _index: tracks.length,
    };
    tracks.push(state.track);
  }
  if (state.track.cues.length) {
    if (typeof state.onTrack === "function" && state.onTrack(state.track) === false) {
      state.active = false;
      sessions.delete(video);
      return;
    }
    state.manager.select(state.track._index);
    if (typeof state.manager.update === "function") {
      const curT =
        typeof state.getCurrentTime === "function"
          ? Number(state.getCurrentTime()) || 0
          : Number(video && video.currentTime) || 0;
      state.manager.update(curT);
    }
  }
}

function registerAltCatalogTracks(state, candidates, usedIndex) {
  if (!state || !state.manager || !Array.isArray(state.manager.tracks)) return;
  const tracks = state.manager.tracks;
  for (let i = 0; i < candidates.length; i++) {
    if (i === usedIndex) continue;
    const item = candidates[i];
    if (item && item.isEnglish) continue; // el inglés sin traducir nunca se ofrece como pista
    const url = item && item.sub && item.sub.url;
    if (!url || !isAllowedCatalogUrl(url)) continue;
    const already = tracks.some((t) => t && t.generated && t.url === url);
    if (already) continue;
    tracks.push({
      generated: true,
      catalogAlt: true,
      cacheId: state.cacheId,
      lang: item.isEnglish ? "en" : "es",
      label: candidateLabel(item.sub, i, item.isEnglish),
      source: "catalog",
      url,
      format: "srt",
      _index: tracks.length,
    });
  }
}

async function getTranscriber(state) {
  if (typeof window !== "undefined" && typeof window.__xeMockTranscriber === "function") {
    return window.__xeMockTranscriber;
  }
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      notify(state, "Sin subtítulos en catálogo; descargando reconocimiento gratuito…");
      const transformers =
        await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2");
      if (transformers.env) {
        transformers.env.allowLocalModels = false;
        transformers.env.useBrowserCache = true;
      }
      const pipeline = transformers.pipeline;
      if (typeof pipeline !== "function") throw new Error("No se pudo cargar el motor Whisper.");
      if (navigator.gpu) {
        try {
          notify(state, "Preparando reconocimiento acelerado…");
          return await pipeline("automatic-speech-recognition", MODEL_ID, { device: "webgpu" });
        } catch (gpuError) {
          console.warn(
            "[X-SyEtv auto subtitles] WebGPU no disponible; se probará CPU cuantizado.",
            gpuError,
          );
        }
      }
      notify(state, "Preparando reconocimiento optimizado en CPU…");
      try {
        return await pipeline("automatic-speech-recognition", MODEL_ID, { dtype: "q8" });
      } catch (q8Error) {
        console.warn(
          "[X-SyEtv auto subtitles] q8 no disponible; usando configuración estándar.",
          q8Error,
        );
        return await pipeline("automatic-speech-recognition", MODEL_ID);
      }
    })().catch((error) => {
      pipelinePromise = null;
      throw error;
    });
  }
  return pipelinePromise;
}

function resampleTo16k(input, inputRate) {
  if (inputRate === TARGET_RATE) return input;
  const ratio = inputRate / TARGET_RATE;
  const length = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const pos = i * ratio;
    const left = Math.floor(pos);
    const right = Math.min(input.length - 1, left + 1);
    const frac = pos - left;
    output[i] = input[left] * (1 - frac) + input[right] * frac;
  }
  return output;
}

function joinParts(parts, length) {
  const result = new Float32Array(length);
  let offset = 0;
  for (let i = 0; i < parts.length && offset < length; i++) {
    const count = Math.min(parts[i].length, length - offset);
    result.set(parts[i].subarray(0, count), offset);
    offset += count;
  }
  return result;
}

function computeRms(samples) {
  if (!samples || !samples.length) return 0;
  let energy = 0;
  const step = Math.max(1, Math.floor(samples.length / 8000));
  let count = 0;
  for (let i = 0; i < samples.length; i += step) {
    energy += samples[i] * samples[i];
    count++;
  }
  return Math.sqrt(energy / Math.max(1, count));
}

function splitFallbackText(text, duration) {
  const sentences = String(text || "").match(/[^.!?。！？]+[.!?。！？]?/g) || [text];
  const clean = sentences.map(cleanText).filter(Boolean);
  const total = clean.reduce((sum, item) => sum + Math.max(1, item.length), 0);
  let cursor = 0;
  return clean.map((item) => {
    const span = (duration * Math.max(1, item.length)) / Math.max(1, total);
    const cue = { start: cursor, end: cursor + span, text: item };
    cursor += span;
    return cue;
  });
}

async function processChunk(state, samples, startTime, duration) {
  if (!state.active || !samples || samples.length < Math.floor(TARGET_RATE * 0.85)) return;
  if (computeRms(samples) < 0.0016) return;
  const transcriber = await getTranscriber(state);
  if (!state.active) return;
  const audio = resampleTo16k(samples, state.sampleRate);
  const result = await transcriber(audio, {
    return_timestamps: true,
    chunk_length_s: 10,
    stride_length_s: 1.5,
    task: "transcribe",
  });
  if (!state.active) return;

  let parts = [];
  if (result && Array.isArray(result.chunks) && result.chunks.length) {
    parts = result.chunks
      .map((item) => {
        const ts = item.timestamp || item.timestamps || [];
        const a = Number(ts[0]);
        const b = Number(ts[1]);
        return {
          start: isFinite(a) ? a : 0,
          end: isFinite(b) && b > a ? b : duration,
          text: cleanText(item.text),
        };
      })
      .filter((item) => !isWhisperHallucination(item.text));
  }
  if (!parts.length && result && result.text && !isWhisperHallucination(result.text)) {
    parts = splitFallbackText(cleanText(result.text), duration);
  }
  if (!parts.length) return;

  const needTr = parts.filter((p) => !seemsSpanish(p.text));
  const workerAsr = needTr.length && workerTranslateUrl ? await translateViaWorker(needTr.map((p) => p.text)) : null;
  let wCursor = 0;
  const translatedParts = await Promise.all(
    parts.map(async (part) => {
      if (seemsSpanish(part.text)) return { part, result: { text: part.text, translated: true } };
      const wHit = workerAsr ? workerAsr[wCursor++] : "";
      if (wHit) return { part, result: { text: wHit, translated: true } };
      let res = await translateToSpanish(part.text);
      if ((!res || !res.translated) && state.active) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        if (state.active) res = await translateToSpanish(part.text);
      }
      return { part, result: res };
    }),
  );
  if (!state.active) return;

  const nowAtFinish = playbackNow(state);
  const isLiveStreamWindow =
    !(state.video && state.video.paused) && nowAtFinish >= startTime - 1 && nowAtFinish - startTime <= 28;
  let liveCursor = nowAtFinish;
  const preparedCues = [];
  let translatedAll = true;

  for (let i = 0; i < translatedParts.length; i++) {
    const part = translatedParts[i].part;
    const translated = translatedParts[i].result;
    if (!translated.translated && !seemsSpanish(part.text)) {
      translatedAll = false;
      continue;
    }
    if (!translated.translated) translatedAll = false;
    const cueText = cleanText(translated.text);
    if (!cueText || isWhisperHallucination(cueText)) continue;

    const rawStart = Math.max(0, startTime + Math.max(0, part.start));
    const rawEnd = Math.max(
      rawStart + 0.8,
      Math.min(startTime + duration + 0.4, startTime + Math.max(part.start + 0.8, part.end)),
    );
    const hold = Math.min(5.5, Math.max(2.6, cueText.length * 0.065));
    let start = rawStart;
    let end = rawEnd;

    // Whisper + traducción tardan ~2–10s: si la frase ya pasó respecto al reloj actual del video,
    // se ancla al instante presente en secuencia para que el espectador sí la vea tras cualquier pausa.
    if (isLiveStreamWindow && rawEnd <= nowAtFinish + 0.9) {
      start = Math.max(nowAtFinish, liveCursor);
      end = start + hold;
      liveCursor = end + 0.05;
    } else if (isLiveStreamWindow && rawEnd < rawStart + hold) {
      end = Math.max(rawEnd, Math.min(rawStart + hold, nowAtFinish + hold));
      if (start > nowAtFinish) start = Math.max(rawStart, nowAtFinish);
      liveCursor = Math.max(liveCursor, end + 0.05);
    }

    start = Math.round(start * 100) / 100;
    end = Math.round(Math.max(start + 1.2, end) * 100) / 100;
    preparedCues.push({ start, end, text: cueText });
  }

  let addedAny = false;
  if (preparedCues.length) {
    // Respeta brevemente una línea que acaba de aparecer (<1.6s) y recorta las anteriores ya leídas
    // porque CollateralSubtitles muestra siempre la primera coincidencia en cues[].
    let minAllowedStart = preparedCues[0].start;
    for (let j = 0; j < state.track.cues.length; j++) {
      const existing = state.track.cues[j];
      if (existing.start <= minAllowedStart && existing.end > minAllowedStart) {
        if (nowAtFinish - existing.start < 1.6 && existing.end - existing.start > 0.5) {
          const cap = Math.min(existing.end, existing.start + 1.8);
          existing.end = Math.round(cap * 100) / 100;
          minAllowedStart = Math.max(minAllowedStart, existing.end + 0.02);
        } else {
          existing.end = Math.round(Math.max(existing.start + 0.25, minAllowedStart - 0.02) * 100) / 100;
        }
      }
    }
    if (minAllowedStart > preparedCues[0].start) {
      const shift = minAllowedStart - preparedCues[0].start;
      for (const cue of preparedCues) {
        cue.start = Math.round((cue.start + shift) * 100) / 100;
        cue.end = Math.round((cue.end + shift) * 100) / 100;
      }
    }

    for (const cue of preparedCues) {
      const duplicate = state.track.cues.some(
        (existing) =>
          (existing.text === cue.text && Math.abs(existing.start - cue.start) < 2.2) ||
          (Math.abs(existing.start - cue.start) < 0.7 && existing.text === cue.text),
      );
      if (duplicate) continue;
      state.track.cues.push(cue);
      addedAny = true;
    }
  }

  if (!state.track.cues.length) return;
  state.track.label = translatedAll
    ? "Automáticos (voz → español)"
    : "Automáticos (voz → español; líneas no traducidas omitidas)";
  state.track.lang = "es";
  state.track.source = "asr";
  state.track.cues.sort((a, b) => a.start - b.start);
  if (addedAny) writeCache(state, false);

  const curTime = playbackNow(state);
  if (state.manager && state.manager._selected !== state.track._index && state.firstCueReady) {
    try {
      state.manager.select(state.track._index);
    } catch (_) {}
  }
  if (state.video._captions && state.video._captions.update) state.video._captions.update(curTime);

  if (!state.firstCueReady && state.track.cues.length) {
    state.firstCueReady = true;
    if (typeof state.onTrack === "function") {
      try {
        if (state.onTrack(state.track) === false) {
          stopState(state, false);
          return;
        }
      } catch (_) {}
    }
    if (state.video._captions && state.video._captions.update) state.video._captions.update(playbackNow(state));
    notify(
      state,
      translatedAll
        ? "Subtítulos automáticos rápidos activos."
        : "Subtítulos automáticos activos; las líneas sin traducción se omitieron.",
    );
  }
}

function disconnectAudioGraph(state) {
  if (!state) return;
  if (state.processor) state.processor.onaudioprocess = null;
  if (!state.usesSharedContext) {
    try {
      if (state.source) state.source.disconnect();
    } catch (_) {}
  } else if (state.source && state.processor) {
    try {
      state.source.disconnect(state.processor);
    } catch (_) {}
  }
  try {
    if (state.processor) state.processor.disconnect();
  } catch (_) {}
  try {
    if (state.silentGain) state.silentGain.disconnect();
  } catch (_) {}
  state.source = null;
  state.processor = null;
  state.silentGain = null;
  if (!state.usesSharedContext) {
    try {
      if (state.stream && typeof state.stream.getTracks === "function") {
        state.stream.getTracks().forEach((track) => track.stop());
      }
    } catch (_) {}
  }
  state.stream = null;
}

function stopState(state, complete) {
  if (!state || !state.active) return;
  state.active = false;
  if (state.watchdogTimer) {
    clearInterval(state.watchdogTimer);
    state.watchdogTimer = null;
  }
  disconnectAudioGraph(state);
  if (!state.usesSharedContext) {
    try {
      if (state.audioContext) {
        state.audioContext.onstatechange = null;
        if (state.audioContext.close) state.audioContext.close();
      }
    } catch (_) {}
  }
  state.usesSharedContext = false;
  state.audioContext = null;
  if (state.video) {
    if (state.onSeeking) state.video.removeEventListener("seeking", state.onSeeking);
    if (state.onPause) state.video.removeEventListener("pause", state.onPause);
    if (state.onPlaying) state.video.removeEventListener("playing", state.onPlaying);
    if (state.onWaiting) state.video.removeEventListener("waiting", state.onWaiting);
    if (state.onEnded) state.video.removeEventListener("ended", state.onEnded);
    if (state.onReload) {
      state.video.removeEventListener("emptied", state.onReload);
      state.video.removeEventListener("loadstart", state.onReload);
    }
    sessions.delete(state.video);
  }
  writeCache(state, !!complete);
}

async function startLocalAsr(video, state) {
  const hasSharedGraph = !!(
    video.__xeAudioGraph &&
    video.__xeAudioGraph.source &&
    video.__xeAudioGraph.context &&
    video.__xeAudioGraph.context.state !== "closed"
  );
  if (
    state.isNativePlayer ||
    (!hasSharedGraph &&
      typeof video.captureStream !== "function" &&
      typeof video.mozCaptureStream !== "function")
  ) {
    notify(state, "Sin subtítulos gratuitos en catálogo para este título.");
    stopState(state, false);
    return;
  }
  if (video.isEncrypted || video.mediaKeys) {
    notify(
      state,
      "Sin subtítulos en catálogo; el contenido protegido (DRM) no permite reconocimiento local.",
    );
    stopState(state, false);
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass && !hasSharedGraph)
    throw new Error("Este navegador no ofrece Web Audio para reconocimiento local.");

  let context = hasSharedGraph ? video.__xeAudioGraph.context : new AudioContextClass();
  const tryResumeContext = async () => {
    const activeCtx = state.audioContext || context;
    if (!activeCtx || activeCtx.state !== "suspended" || typeof activeCtx.resume !== "function") return;
    try {
      await Promise.race([
        activeCtx.resume().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
    } catch (_) {}
  };
  await tryResumeContext();
  if (context.state === "suspended" && typeof document !== "undefined" && document.addEventListener) {
    const resumeOnGesture = () => {
      const ctxNow = state.audioContext || context;
      try { ctxNow && ctxNow.resume && ctxNow.resume().catch(() => {}); } catch (_) {}
    };
    document.addEventListener("pointerdown", resumeOnGesture, { once: true });
    document.addEventListener("keydown", resumeOnGesture, { once: true });
  }

  state.audioContext = context;
  state.sampleRate = context.sampleRate || 48000;
  state.noiseFloor = 0.0012;
  state.preRoll = [];
  state.chunkStartTime = 0;
  state.lastAudioCallbackTs = Date.now();
  state.lastResumeTs = Date.now();
  state.rebuildCount = 0;
  state.zeroAudioFrames = 0;

  let minSamples = Math.floor(state.sampleRate * MIN_CHUNK_SECONDS);
  let shortPauseSamples = Math.floor(state.sampleRate * 1.0);
  let targetSamples = Math.floor(state.sampleRate * TARGET_CHUNK_SECONDS);
  let maxSamples = Math.floor(state.sampleRate * MAX_CHUNK_SECONDS);

  function resetCaptureBuffer() {
    state.parts = [];
    state.sampleCount = 0;
    state.hasSpeech = false;
    state.silentFrames = 0;
    state.preRoll = [];
    state.chunkStartTime = 0;
  }

  async function runNext() {
    if (state.processing || !state.queue.length || !state.active) return;
    state.processing = true;
    const task = state.queue.shift();
    try {
      await processChunk(state, task.samples, task.start, task.duration);
    } catch (error) {
      console.warn("[X-SyEtv auto subtitles] chunk failed", error);
      if (!state.errorNotified) {
        state.errorNotified = true;
        notify(state, "No se pudo procesar un fragmento; se continuará intentando.");
      }
    } finally {
      state.processing = false;
    }
    if (state.active && state.queue.length) runNext();
  }

  function flushBuffer() {
    if (!state.sampleCount || !state.parts.length) {
      resetCaptureBuffer();
      return;
    }
    const samples = joinParts(state.parts, state.sampleCount);
    const dur = samples.length / Math.max(1, state.sampleRate);
    const end = Math.max(0, playbackNow(state));
    const startAt =
      state.chunkStartTime > 0
        ? Math.max(0, Math.min(state.chunkStartTime, Math.max(0, end - dur)))
        : Math.max(0, end - dur);
    resetCaptureBuffer();
    if (dur >= 0.9 && computeRms(samples) >= 0.0018) {
      while (state.queue.length >= 2) state.queue.shift(); // Prioriza siempre el audio en curso
      state.queue.push({ samples, start: startAt, duration: dur });
      runNext();
    }
  }

  function handleAudioProcess(event) {
    state.lastAudioCallbackTs = Date.now();
    if (!state.active || video.paused || video.seeking || video.ended) return;
    const input = event.inputBuffer.getChannelData(0);
    const frameCopy = new Float32Array(input);
    const rms = computeRms(frameCopy);

    if (
      (state.usesSharedContext || (video.__xeAudioGraph && video.__xeAudioGraph.active)) &&
      rms === 0 &&
      !video.muted &&
      Number(video.volume || 1) > 0 &&
      Number(video.currentTime || 0) > 0
    ) {
      state.zeroAudioFrames = (state.zeroAudioFrames || 0) + 1;
      if (state.zeroAudioFrames >= 45) {
        notify(state, "Subtítulos por voz pausados para evitar conflicto con el potenciador de sonido.");
        stopState(state, false);
        return;
      }
    } else if (rms > 0) {
      state.zeroAudioFrames = 0;
    }

    if (!state.hasSpeech) {
      if (rms < 0.02) {
        state.noiseFloor = Math.max(0.0005, state.noiseFloor * 0.92 + rms * 0.08);
      }
      const speechThreshold = Math.max(VAD_SPEECH_RMS, Math.min(0.012, state.noiseFloor * 2.1));
      if (rms < speechThreshold) {
        state.preRoll.push(frameCopy);
        if (state.preRoll.length > PREROLL_FRAMES) state.preRoll.shift();
        return; // Descarta silencio puro antes de empezar a hablar, conservando un breve pre-roll
      }
      state.hasSpeech = true;
      let preSamples = 0;
      for (const pre of state.preRoll) {
        state.parts.push(pre);
        state.sampleCount += pre.length;
        preSamples += pre.length;
      }
      state.preRoll = [];
      state.chunkStartTime = Math.max(0, playbackNow(state) - preSamples / Math.max(1, state.sampleRate));
    }

    state.parts.push(frameCopy);
    state.sampleCount += frameCopy.length;

    const pauseThreshold = Math.max(VAD_PAUSE_RMS, Math.min(0.008, state.noiseFloor * 1.45));
    if (rms < pauseThreshold) state.silentFrames = (state.silentFrames || 0) + 1;
    else state.silentFrames = 0;

    const hitNaturalPause =
      state.sampleCount >= minSamples && state.silentFrames >= VAD_PAUSE_FRAMES;
    const hitShortPhrasePause =
      state.sampleCount >= shortPauseSamples && state.silentFrames >= 4;
    const hitTargetPause = state.sampleCount >= targetSamples && state.silentFrames >= 1;
    const hitMaxCap = state.sampleCount >= maxSamples;

    if (hitNaturalPause || hitShortPhrasePause || hitTargetPause || hitMaxCap) flushBuffer();
  }

  function bindCaptureGraph(isInitial) {
    disconnectAudioGraph(state);
    const shared =
      video.__xeAudioGraph &&
      video.__xeAudioGraph.source &&
      video.__xeAudioGraph.context &&
      video.__xeAudioGraph.context.state !== "closed"
        ? video.__xeAudioGraph
        : null;

    if (shared) {
      if (!state.usesSharedContext && state.audioContext && state.audioContext !== shared.context) {
        try {
          state.audioContext.onstatechange = null;
          if (state.audioContext.close) state.audioContext.close();
        } catch (_) {}
      }
      context = shared.context;
      state.audioContext = context;
      state.usesSharedContext = true;
      try {
        const processor = context.createScriptProcessor(4096, 1, 1);
        const silentGain = context.createGain();
        silentGain.gain.value = 0;
        shared.source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(context.destination);

        state.stream = null;
        state.source = shared.source;
        state.processor = processor;
        state.silentGain = silentGain;
        state.sampleRate = context.sampleRate || 48000;
        minSamples = Math.floor(state.sampleRate * MIN_CHUNK_SECONDS);
        shortPauseSamples = Math.floor(state.sampleRate * 1.0);
        targetSamples = Math.floor(state.sampleRate * TARGET_CHUNK_SECONDS);
        maxSamples = Math.floor(state.sampleRate * MAX_CHUNK_SECONDS);
        state.lastAudioCallbackTs = Date.now();
        state.zeroAudioFrames = 0;
        processor.onaudioprocess = handleAudioProcess;
        return true;
      } catch (_sharedErr) {
        if (isInitial) {
          notify(state, "Los subtítulos por voz no son compatibles con el potenciador en este navegador.");
          stopState(state, false);
        }
        return false;
      }
    }

    state.usesSharedContext = false;
    let stream;
    try {
      stream = (video.captureStream || video.mozCaptureStream).call(video);
    } catch (_captureErr) {
      if (isInitial) {
        notify(state, "Sin subtítulos en catálogo para este título; el servidor del vídeo impide captura local.");
        stopState(state, false);
      }
      return false;
    }
    const audioTracks = stream && stream.getAudioTracks ? stream.getAudioTracks() : [];
    if (!audioTracks.length) {
      if (isInitial) {
        notify(state, "Sin subtítulos en catálogo para este título; no se detectó audio capturable.");
        stopState(state, false);
      }
      return false;
    }
    if (!state.audioContext || state.audioContext.state === "closed") {
      context = new AudioContextClass();
      state.audioContext = context;
    }
    if (!context.onstatechange) {
      context.onstatechange = () => {
        if (state.active && !video.paused && context.state === "suspended" && typeof context.resume === "function") {
          try { context.resume().catch(() => {}); } catch (_) {}
        }
      };
    }
    const source = context.createMediaStreamSource(stream);
    const processor = context.createScriptProcessor(4096, 1, 1);
    const silentGain = context.createGain();
    silentGain.gain.value = 0;
    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(context.destination);

    state.stream = stream;
    state.source = source;
    state.processor = processor;
    state.silentGain = silentGain;
    state.sampleRate = context.sampleRate || 48000;
    minSamples = Math.floor(state.sampleRate * MIN_CHUNK_SECONDS);
    shortPauseSamples = Math.floor(state.sampleRate * 1.0);
    targetSamples = Math.floor(state.sampleRate * TARGET_CHUNK_SECONDS);
    maxSamples = Math.floor(state.sampleRate * MAX_CHUNK_SECONDS);
    state.lastAudioCallbackTs = Date.now();
    processor.onaudioprocess = handleAudioProcess;
    return true;
  }

  state.rebindGraph = () => {
    if (!state.active) return false;
    return bindCaptureGraph(false);
  };

  if (!bindCaptureGraph(true)) return;

  state.onSeeking = () => {
    resetCaptureBuffer();
    state.queue = [];
    state.lastResumeTs = Date.now();
  };
  state.onPause = () => {
    if (state.hasSpeech && state.sampleCount >= shortPauseSamples) {
      flushBuffer();
    } else {
      resetCaptureBuffer();
    }
  };
  state.onWaiting = () => {
    if (state.hasSpeech && state.sampleCount >= shortPauseSamples) {
      flushBuffer();
    }
  };
  state.onPlaying = () => {
    state.lastResumeTs = Date.now();
    tryResumeContext();
    if (video.__xeAudioGraph && video.__xeAudioGraph.source && video.__xeAudioGraph.context && video.__xeAudioGraph.context.state !== "closed" && !state.usesSharedContext) {
      bindCaptureGraph(false);
      return;
    }
    const tracks = state.stream && state.stream.getAudioTracks ? state.stream.getAudioTracks() : [];
    const trackDead = !state.usesSharedContext && (!tracks.length || tracks.every((t) => t && t.readyState === "ended"));
    if (trackDead && state.rebuildCount < 6) {
      state.rebuildCount++;
      bindCaptureGraph(false);
    }
  };
  state.onEnded = () => {
    const last = state.track.cues[state.track.cues.length - 1];
    const complete = Number(video.duration) > 0 && last && last.end >= Number(video.duration) - 60;
    stopState(state, !!complete);
  };
  state.onReload = () => stopState(state, false);

  video.addEventListener("seeking", state.onSeeking);
  video.addEventListener("pause", state.onPause);
  video.addEventListener("playing", state.onPlaying);
  video.addEventListener("waiting", state.onWaiting);
  video.addEventListener("ended", state.onEnded, { once: true });
  video.addEventListener("emptied", state.onReload, { once: true });
  video.addEventListener("loadstart", state.onReload, { once: true });

  // Si tras una pausa o cambio de segmento Web Audio queda suspendido o deja de entregar audio,
  // reactiva el contexto o reconecta captureStream / grafo compartido automáticamente.
  state.watchdogTimer = setInterval(() => {
    if (!state.active || video.paused || video.seeking || video.ended) return;
    if (Number(video.readyState) < 2) return;
    if (state.audioContext && state.audioContext.state === "suspended" && typeof state.audioContext.resume === "function") {
      try { state.audioContext.resume().catch(() => {}); } catch (_) {}
    }
    const quietAnchor = Math.max(state.lastAudioCallbackTs || 0, state.lastResumeTs || 0);
    if (Date.now() - quietAnchor > 4000 && state.rebuildCount < 6) {
      state.rebuildCount++;
      state.lastResumeTs = Date.now();
      bindCaptureGraph(false);
    }
  }, 2500);

  notify(
    state,
    state.track.cues.length
      ? "Continuando subtítulos rápidos desde este punto…"
      : "Reconocimiento rápido en vivo preparado; aparecerán conforme hablen.",
  );
}

async function start(video, options) {
  if (!video) return;
  const existingSession = sessions.get(video);
  if (existingSession) {
    const detached = !existingSession.isNativePlayer && existingSession.manager && video._captions !== existingSession.manager;
    const otherTitle = existingSession.cacheId !== ((options && (options.cacheKey || options.title)) || "vod");
    if (!detached && !otherTitle) return;
    stopState(existingSession, false);
  }

  const opts = options || {};
  workerTranslateUrl = /^https?:\/\//i.test(String(opts.translateUrl || "")) ? String(opts.translateUrl) : "";
  const state = {
    video,
    active: true,
    onStatus: opts.onStatus,
    onTrack: opts.onTrack,
    getCurrentTime: opts.getCurrentTime,
    isNativePlayer: !!opts.isNativePlayer,
    cacheId: opts.cacheKey || opts.title || "vod",
    sampleRate: 48000,
    parts: [],
    sampleCount: 0,
    hasSpeech: false,
    silentFrames: 0,
    processing: false,
    queue: [],
    firstCueReady: false,
  };
  sessions.set(video, state);

  const memHit = resolvedMemoryCache.get(state.cacheId);
  const diskHit = readCache(state.cacheId);
  let cached = (memHit && memHit.complete && memHit.cues && memHit.cues.length)
    ? memHit
    : (diskHit.complete ? diskHit : { cues: [], complete: false, label: "", source: "" });
  if (cached.complete && cached.cues.length && subtitleFitsDuration(cached.cues, mediaDuration(video, opts)) === false) {
    try { localStorage.removeItem(cacheKey(state.cacheId)); } catch (_) {}
    resolvedMemoryCache.delete(state.cacheId);
    cached = { cues: [], complete: false, label: "", source: "" };
  }
  attachTrack(video, state, cached, opts);
  if (cached.complete && cached.cues.length) {
    state.active = false;
    sessions.delete(video);
    notify(
      state,
      cached.source === "catalog"
        ? "Subtítulos de catálogo recuperados."
        : "Subtítulos automáticos recuperados de la caché.",
    );
    return;
  }
  if (cached.cues.length) state.firstCueReady = true;

  try {
    const candidates = await fetchCatalogCandidates(opts);
    if (!state.active) return;

    let mismatched = 0;
    for (let i = 0; i < candidates.length; i++) {
      if (!state.active) return;
      try {
        const rawText = await fetchTextSafe(candidates[i].sub.url, 9000);
        if (!state.active) return;
        const parsedCues = parseSubtitleText(rawText);
        if (parsedCues && parsedCues.length >= 3) {
          if (subtitleFitsDuration(parsedCues, mediaDuration(video, opts)) === false) {
            mismatched++; // otro corte del video: se vería desfasado
            continue;
          }
          state.track.cues = parsedCues;
          state.track.source = "catalog";
          state.track.lang = candidates[i].isEnglish ? "en" : "es";
          state.track.label = candidateLabel(candidates[i].sub, i, candidates[i].isEnglish);
          state.track.url = candidates[i].sub.url;
          registerAltCatalogTracks(state, candidates, i);

          // El inglés es solo la fuente de traducción: la pista queda vacía hasta que haya español.
          if (candidates[i].isEnglish) {
            notify(state, "Subtítulos en inglés encontrados; traduciendo al español…");
            const englishCues = parsedCues;
            state.track.cues = [];
            state.track.lang = "es";
            state.track.source = "catalog-translated";
            state.track.label = "Catálogo · Español (traduciendo…)";
            let revealed = false;
            state.revealTrack = () => {
              if (revealed) return true;
              revealed = true;
              state.firstCueReady = true;
              if (typeof state.onTrack === "function" && state.onTrack(state.track) === false) {
                state.active = false;
                sessions.delete(video);
                return false;
              }
              state.manager.select(state.track._index);
              return true;
            };
            await progressiveTranslateEnglishTrack(state, state.track, englishCues);
            state.revealTrack = null;
            if (!state.active) return;
            if (!state.track.cues.length) continue;
            if (!revealed) {
              state.firstCueReady = true;
              if (typeof state.onTrack === "function" && state.onTrack(state.track) === false) {
                state.active = false;
                sessions.delete(video);
                return;
              }
              state.manager.select(state.track._index);
            }
            if (typeof state.manager.update === "function") {
              const curTime = typeof state.getCurrentTime === "function"
                ? Number(state.getCurrentTime()) || 0
                : Number(video && video.currentTime) || 0;
              state.manager.update(curTime);
            }
            notify(state, "Subtítulos traducidos al español listos.");
            state.active = false;
            sessions.delete(video);
            return;
          } else {
            writeCache(state, true);
            resolvedMemoryCache.set(state.cacheId, {
              cues: parsedCues,
              complete: true,
              label: state.track.label,
              source: "catalog",
            });
          }

          state.firstCueReady = true;
          if (typeof state.onTrack === "function" && state.onTrack(state.track) === false) {
            state.active = false;
            sessions.delete(video);
            return;
          }
          state.manager.select(state.track._index);
          if (typeof state.manager.update === "function") {
            const curTime = typeof state.getCurrentTime === "function"
              ? Number(state.getCurrentTime()) || 0
              : Number(video && video.currentTime) || 0;
            state.manager.update(curTime);
          }
          notify(state, candidates[i].isEnglish
            ? "Subtítulos traducidos al español listos."
            : "Subtítulos gratuitos de catálogo listos.");
          state.active = false;
          sessions.delete(video);
          return;
        }
      } catch (subErr) {
        console.warn("[X-SyEtv auto subtitles] candidato de catálogo descartado:", subErr);
      }
    }

    if (!state.active) return;
    if (mismatched) notify(state, "Los subtítulos del catálogo no coinciden con la duración de este video; no se muestran.");
    await startLocalAsr(video, state);
  } catch (error) {
    stopState(state, false);
    throw error;
  }
}

async function loadTrack(video, track) {
  if (!track || !track.url || !isAllowedCatalogUrl(track.url)) return false;
  if (String(track.lang || "").toLowerCase().indexOf("en") === 0) return false;
  const text = await fetchTextSafe(track.url, 9000);
  const parsed = parseSubtitleText(text);
  if (!parsed || !parsed.length) throw new Error("Subtítulo vacío");
  track.cues = parsed;
  if (video && video._captions && typeof video._captions.select === "function") {
    video._captions.select(track._index);
  }
  return true;
}

function stop(video) {
  const state = video && sessions.get(video);
  if (state) stopState(state, false);
}

function isRunning(video) {
  const state = video && sessions.get(video);
  return !!(state && state.active);
}

function rebind(video) {
  const state = video && sessions.get(video);
  return !!(state && state.active && typeof state.rebindGraph === "function" && state.rebindGraph());
}

window.XeAutoSubs = {
  start,
  stop,
  isRunning,
  rebind,
  loadTrack,
  isAllowedCatalogUrl,
  parseSubtitleText,
  version: "3.1.0",
};

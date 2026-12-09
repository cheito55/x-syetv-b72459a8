/*
 * X-SyEtv - Subtítulos automáticos para VOD/series.
 * Whisper tiny se ejecuta localmente en el navegador (Transformers.js/ONNX).
 * Solo se envía texto reconocido a traductores públicos; nunca se envía el audio.
 * Es opcional: no interviene en TV en directo ni en la ruta normal de reproducción.
 */
const MODEL_ID = 'onnx-community/whisper-tiny';
const MODEL_CACHE_PREFIX = 'xsyetv-auto-subs-v1:';
const CHUNK_SECONDS = 20;
const TARGET_RATE = 16000;
const sessions = new WeakMap();
let pipelinePromise = null;

function notify(state, message) {
  if (state && typeof state.onStatus === 'function') {
    try { state.onStatus(message); } catch (_) {}
  }
}

function cacheKey(value) {
  return MODEL_CACHE_PREFIX + encodeURIComponent(String(value || 'vod').slice(0, 180));
}

function readCache(key) {
  try {
    const raw = localStorage.getItem(cacheKey(key));
    if (!raw) return { cues: [], complete: false };
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.cues)) return { cues: [], complete: false };
    return { cues: data.cues.filter(c => c && Number(c.end) > Number(c.start) && typeof c.text === 'string'), complete: !!data.complete };
  } catch (_) { return { cues: [], complete: false }; }
}

function writeCache(state, complete) {
  if (!state || !state.cacheId || !state.track) return;
  try {
    let cues = state.track.cues.slice(-5000);
    let payload = JSON.stringify({ version: 1, updated: Date.now(), complete: !!complete, cues });
    try { localStorage.setItem(cacheKey(state.cacheId), payload); }
    catch (_) {
      cues = cues.slice(-Math.max(100, Math.floor(cues.length * 0.7)));
      localStorage.setItem(cacheKey(state.cacheId), JSON.stringify({ version: 1, updated: Date.now(), complete: false, cues }));
    }
  } catch (_) { /* El almacenamiento es una mejora; no debe afectar al video. */ }
}

async function getTranscriber(state) {
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      notify(state, 'Descargando el motor de reconocimiento gratuito…');
      const transformers = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2');
      if (transformers.env) {
        transformers.env.allowLocalModels = false;
        transformers.env.useBrowserCache = true;
      }
      const pipeline = transformers.pipeline;
      if (typeof pipeline !== 'function') throw new Error('No se pudo cargar el motor Whisper.');
      if (navigator.gpu) {
        try {
          notify(state, 'Preparando reconocimiento acelerado…');
          return await pipeline('automatic-speech-recognition', MODEL_ID, { device: 'webgpu' });
        } catch (gpuError) {
          console.warn('[X-SyEtv auto subtitles] WebGPU no disponible; se probará CPU/WASM.', gpuError);
        }
      }
      notify(state, 'Preparando reconocimiento en el procesador…');
      return await pipeline('automatic-speech-recognition', MODEL_ID);
    })().catch(error => {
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

async function fetchWithTimeout(url, options, ms) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), ms || 9000) : null;
  try {
    const opts = Object.assign({}, options || {});
    if (controller) opts.signal = controller.signal;
    return await fetch(url, opts);
  } finally { if (timer) clearTimeout(timer); }
}

async function translateToSpanish(text) {
  const clean = String(text || '').trim();
  if (!clean) return { text: clean, translated: false };
  // Google Translate web endpoint: gratuito y sin clave, pero no es una API con SLA.
  try {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=' + encodeURIComponent(clean);
    const response = await fetchWithTimeout(url, { method: 'GET', mode: 'cors' }, 8000);
    if (response.ok) {
      const data = await response.json();
      const translated = Array.isArray(data) && Array.isArray(data[0]) ? data[0].map(row => row && row[0] || '').join('').trim() : '';
      if (translated) return { text: translated, translated: true };
    }
  } catch (_) {}
  // Instancia pública comunitaria como respaldo. Puede limitar o suspender el acceso.
  try {
    const response = await fetchWithTimeout('https://translate.argosopentech.com/translate', {
      method: 'POST', mode: 'cors', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: clean, source: 'auto', target: 'es', format: 'text' })
    }, 9000);
    if (response.ok) {
      const data = await response.json();
      if (data && data.translatedText) return { text: String(data.translatedText), translated: true };
    }
  } catch (_) {}
  return { text: clean, translated: false };
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').replace(/<[^>]*>/g, '').trim();
}

function splitFallbackText(text, duration) {
  const sentences = String(text || '').match(/[^.!?。！？]+[.!?。！？]?/g) || [text];
  const clean = sentences.map(cleanText).filter(Boolean);
  const total = clean.reduce((sum, item) => sum + Math.max(1, item.length), 0);
  let cursor = 0;
  return clean.map(item => {
    const span = duration * Math.max(1, item.length) / Math.max(1, total);
    const cue = { start: cursor, end: cursor + span, text: item };
    cursor += span;
    return cue;
  });
}

async function processChunk(state, samples, startTime, duration) {
  if (!state.active || !samples || samples.length < TARGET_RATE * 2) return;
  let energy = 0;
  const energyStep = Math.max(1, Math.floor(samples.length / 12000));
  for (let i = 0; i < samples.length; i += energyStep) energy += samples[i] * samples[i];
  if (Math.sqrt(energy / Math.max(1, Math.ceil(samples.length / energyStep))) < 0.004) return;
  const transcriber = await getTranscriber(state);
  if (!state.active) return;
  const audio = resampleTo16k(samples, state.sampleRate);
  const result = await transcriber(audio, { return_timestamps: true, task: 'transcribe' });
  if (!state.active) return;
  let parts = [];
  if (result && Array.isArray(result.chunks) && result.chunks.length) {
    parts = result.chunks.map(item => {
      const ts = item.timestamp || item.timestamps || [];
      const a = Number(ts[0]);
      const b = Number(ts[1]);
      return { start: isFinite(a) ? a : 0, end: isFinite(b) && b > a ? b : duration, text: cleanText(item.text) };
    }).filter(item => item.text);
  }
  if (!parts.length && result && result.text) parts = splitFallbackText(cleanText(result.text), duration);
  if (!parts.length) return;

  const translatedParts = await Promise.all(parts.map(async part => ({ part, result: await translateToSpanish(part.text) })));
  if (!state.active) return;
  let translatedAll = true;
  for (let i = 0; i < translatedParts.length; i++) {
    const part = translatedParts[i].part;
    const translated = translatedParts[i].result;
    const start = Math.max(0, startTime + Math.max(0, part.start));
    const end = Math.max(start + 0.35, Math.min(startTime + duration, startTime + Math.max(part.start + 0.35, part.end)));
    if (!translated.translated) translatedAll = false;
    const cueText = cleanText(translated.text);
    if (!cueText) continue;
    const duplicate = state.track.cues.some(existing => Math.abs(existing.start - start) < 1.25 && Math.abs(existing.end - end) < 2.5);
    if (duplicate) continue;
    state.track.cues.push({ start, end, text: cueText });
  }
  state.track.label = translatedAll ? 'Automáticos (voz → español)' : 'Automáticos (voz; traducción parcial)';
  state.track.lang = 'es';
  state.track.cues.sort((a, b) => a.start - b.start);
  writeCache(state, false);
  if (state.video._captions && state.video._captions.update) state.video._captions.update(Number(state.video.currentTime) || 0);
  if (!state.firstCueReady && state.track.cues.length) {
    state.firstCueReady = true;
    if (typeof state.onTrack === 'function') {
      try { state.onTrack(state.track); } catch (_) {}
    }
    notify(state, translatedAll ? 'Subtítulos automáticos en español activos.' : 'Reconocimiento activo; algunos textos quedaron en su idioma original.');
  }
}

function attachTrack(video, state, cached) {
  const layer = document.getElementById('subtitle-layer') || document.getElementById('player-subtitles');
  if (!window.CollateralSubtitles || !layer) throw new Error('El reproductor no permite mostrar pistas externas.');
  if (video._captions && typeof video._captions.select === 'function') {
    state.manager = video._captions;
  } else {
    state.manager = window.CollateralSubtitles.create(video, layer, []);
    video._captions = state.manager;
    state.manager._selected = -1;
    const originalSelect = state.manager.select;
    state.manager.select = function (index) { state.manager._selected = Number(index); return originalSelect(index); };
  }
  const tracks = state.manager.tracks || (state.manager.tracks = []);
  let existingIndex = -1;
  for (let i = 0; i < tracks.length; i++) {
    if (tracks[i] && tracks[i].generated && tracks[i].cacheId === state.cacheId) { existingIndex = i; break; }
  }
  if (existingIndex >= 0) {
    state.track = tracks[existingIndex];
    state.track.cues = cached || [];
    state.track._index = existingIndex;
  } else {
    state.track = { generated: true, cacheId: state.cacheId, lang: 'es', label: 'Automáticos (voz → español)', format: 'vtt', cues: cached || [], _index: tracks.length };
    tracks.push(state.track);
  }
  if (state.track.cues.length) {
    state.manager.select(state.track._index);
    if (typeof state.onTrack === 'function') state.onTrack(state.track);
  }
}

function stopState(state, complete) {
  if (!state || !state.active) return;
  state.active = false;
  if (state.processor) state.processor.onaudioprocess = null;
  try { if (state.source) state.source.disconnect(); } catch (_) {}
  try { if (state.processor) state.processor.disconnect(); } catch (_) {}
  try { if (state.silentGain) state.silentGain.disconnect(); } catch (_) {}
  try { if (state.stream) state.stream.getTracks().forEach(track => track.stop()); } catch (_) {}
  try { if (state.audioContext && state.audioContext.close) state.audioContext.close(); } catch (_) {}
  if (state.video) {
    state.video.removeEventListener('seeking', state.onSeeking);
    state.video.removeEventListener('ended', state.onEnded);
    state.video.removeEventListener('emptied', state.onReload);
    state.video.removeEventListener('loadstart', state.onReload);
    sessions.delete(state.video);
  }
  writeCache(state, !!complete);
}

async function start(video, options) {
  if (!video || typeof video.captureStream !== 'function' && typeof video.mozCaptureStream !== 'function') {
    throw new Error('Este dispositivo no permite capturar el audio del reproductor. Los subtítulos originales siguen disponibles.');
  }
  if (sessions.has(video)) return;
  if (video.isEncrypted || video.mediaKeys) throw new Error('El contenido protegido (DRM) no permite reconocimiento local.');
  const opts = options || {};
  const state = { video, active: true, onStatus: opts.onStatus, onTrack: opts.onTrack, cacheId: opts.cacheKey || opts.title || 'vod', sampleRate: 48000, parts: [], sampleCount: 0, processing: false, queue: [], firstCueReady: false };
  sessions.set(video, state);
  const cached = readCache(state.cacheId);
  attachTrack(video, state, cached.cues);
  if (cached.complete && cached.cues.length) {
    state.active = false;
    sessions.delete(video);
    notify(state, 'Subtítulos automáticos recuperados de la caché.');
    return;
  }
  if (cached.cues.length) state.firstCueReady = true;
  try {
    const stream = (video.captureStream || video.mozCaptureStream).call(video);
    const audioTracks = stream && stream.getAudioTracks ? stream.getAudioTracks() : [];
    if (!audioTracks.length) throw new Error('No se pudo capturar el audio de esta fuente. Puede estar bloqueado por CORS o DRM.');
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Este navegador no ofrece Web Audio para el reconocimiento.');
    const context = new AudioContextClass();
    await context.resume();
    const source = context.createMediaStreamSource(stream);
    const processor = context.createScriptProcessor(4096, 1, 1);
    const silentGain = context.createGain();
    silentGain.gain.value = 0;
    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(context.destination);
    state.stream = stream;
    state.audioContext = context;
    state.source = source;
    state.processor = processor;
    state.silentGain = silentGain;
    state.sampleRate = context.sampleRate || 48000;
    const targetSamples = Math.floor(state.sampleRate * CHUNK_SECONDS);

    async function runNext() {
      if (state.processing || !state.queue.length || !state.active) return;
      state.processing = true;
      const task = state.queue.shift();
      try { await processChunk(state, task.samples, task.start, task.duration); }
      catch (error) { console.warn('[X-SyEtv auto subtitles] chunk failed', error); if (!state.errorNotified) { state.errorNotified = true; notify(state, 'No se pudo procesar un fragmento; se continuará intentando.'); } }
      state.processing = false;
      if (state.active && state.queue.length) runNext();
    }

    processor.onaudioprocess = event => {
      if (!state.active || video.paused || video.seeking || video.ended) return;
      const input = event.inputBuffer.getChannelData(0);
      state.parts.push(new Float32Array(input));
      state.sampleCount += input.length;
      while (state.sampleCount >= targetSamples) {
        const all = joinParts(state.parts, state.sampleCount);
        const samples = all.slice(0, targetSamples);
        const remain = all.slice(targetSamples);
        state.parts = remain.length ? [remain] : [];
        state.sampleCount = remain.length;
        const end = Math.max(0, Number(video.currentTime) || 0);
        const startAt = Math.max(0, end - CHUNK_SECONDS);
        if (state.queue.length < 2) state.queue.push({ samples, start: startAt, duration: CHUNK_SECONDS });
        runNext();
      }
    };
    state.onSeeking = () => { state.parts = []; state.sampleCount = 0; };
    state.onEnded = () => {
      const last = state.track.cues[state.track.cues.length - 1];
      const complete = Number(video.duration) > 0 && last && last.end >= Number(video.duration) - 60;
      stopState(state, !!complete);
    };
    state.onReload = () => stopState(state, false);
    video.addEventListener('seeking', state.onSeeking);
    video.addEventListener('ended', state.onEnded, { once: true });
    video.addEventListener('emptied', state.onReload, { once: true });
    video.addEventListener('loadstart', state.onReload, { once: true });
    notify(state, cached.cues.length ? 'Continuando subtítulos automáticos desde el punto actual…' : 'Reconocimiento preparado. Se generarán subtítulos mientras avanza la película.');
  } catch (error) {
    stopState(state, false);
    throw error;
  }
}

function stop(video) {
  const state = video && sessions.get(video);
  if (state) stopState(state, false);
}

function isRunning(video) {
  const state = video && sessions.get(video);
  return !!(state && state.active);
}

window.XeAutoSubs = { start, stop, isRunning, version: '1.0.0' };

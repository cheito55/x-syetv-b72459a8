package com.xsyetv.exoplayer;

import android.util.Base64;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Servidor HTTP loopback (127.0.0.1) para entregar playlists VOD (.ts+idxg)
 * y Live del portal a ExoPlayer sin CORS, sin pasar bytes por el Worker,
 * con caché en RAM, prefetch anticipado del bloque 0 y N+1, y renovación
 * automática de licencia SLB ante 401/403/410 o respuestas HTML.
 */
public final class XeLocalHlsServer {
    private static final String TAG = "XeLocalHlsServer";
    private static final Pattern URI_ATTR_PATTERN = Pattern.compile("URI=[\"']([^\"']+)[\"']");
    private static final Pattern RANGE_HEADER_PATTERN = Pattern.compile("^bytes=(\\d*)-(\\d*)$", Pattern.CASE_INSENSITIVE);
    private static final long MAX_PREFETCH_SEG_BYTES = 16L * 1024L * 1024L;
    private static final long SESSION_RENEW_AGE_MS = 12L * 60L * 1000L;
    private static final long SESSION_EXPIRY_MARGIN_MS = 180L * 1000L;

    private static final class VodSessionMeta {
        volatile String url;
        volatile String host;
        volatile JSONObject headers;
        volatile long startedAt;
        volatile long expiredSec;
        final long[] segStarts;
        final long[] segEnds;

        VodSessionMeta(String url, String host, JSONObject headers, long startedAt, long expiredSec, long[] segStarts, long[] segEnds) {
            this.url = url;
            this.host = host;
            this.headers = headers;
            this.startedAt = startedAt;
            this.expiredSec = expiredSec;
            this.segStarts = segStarts;
            this.segEnds = segEnds;
        }

        boolean needsRenew() {
            if (url == null || url.isEmpty()) return true;
            long now = System.currentTimeMillis();
            if (expiredSec > 0 && (expiredSec * 1000L - now) < SESSION_EXPIRY_MARGIN_MS) return true;
            return (now - startedAt) > SESSION_RENEW_AGE_MS;
        }
    }

    private static final class LiveSessionMeta {
        volatile String manifestUrl;
        volatile JSONObject lastHeaders;
        volatile long lastHeadersAt;
        volatile long startedAt;
        volatile long expiredSec;
        final Map<String, Integer> uriToSeq = new LinkedHashMap<>();
        int nextSeq = 1000;

        LiveSessionMeta(String manifestUrl, JSONObject lastHeaders, long startedAt, long expiredSec) {
            this.manifestUrl = manifestUrl;
            this.lastHeaders = lastHeaders;
            this.lastHeadersAt = lastHeaders != null ? System.currentTimeMillis() : 0L;
            this.startedAt = startedAt;
            this.expiredSec = expiredSec;
        }

        boolean needsRenew() {
            if (lastHeaders == null) return true;
            long now = System.currentTimeMillis();
            if (expiredSec > 0 && (expiredSec * 1000L - now) < SESSION_EXPIRY_MARGIN_MS) return true;
            return (now - startedAt) > 10L * 60L * 1000L;
        }

        synchronized int[] assignSequences(List<String> uris) {
            int n = uris.size();
            int[] seqs = new int[n];
            if (n == 0) return seqs;

            int knownIdx = -1;
            for (int i = 0; i < n; i++) {
                if (uriToSeq.containsKey(uris.get(i))) {
                    knownIdx = i;
                    break;
                }
            }
            if (knownIdx >= 0) {
                int baseSeq = uriToSeq.get(uris.get(knownIdx));
                for (int b = knownIdx; b >= 0; b--) {
                    int prevSeq = baseSeq - (knownIdx - b);
                    uriToSeq.put(uris.get(b), prevSeq);
                    seqs[b] = prevSeq;
                }
                for (int f = knownIdx + 1; f < n; f++) {
                    int nextVal = baseSeq + (f - knownIdx);
                    uriToSeq.put(uris.get(f), nextVal);
                    seqs[f] = nextVal;
                    if (nextVal >= nextSeq) nextSeq = nextVal + 1;
                }
            } else {
                for (int i = 0; i < n; i++) {
                    int fresh = nextSeq++;
                    uriToSeq.put(uris.get(i), fresh);
                    seqs[i] = fresh;
                }
            }
            while (uriToSeq.size() > 240) {
                Iterator<String> it = uriToSeq.keySet().iterator();
                if (it.hasNext()) {
                    it.next();
                    it.remove();
                } else {
                    break;
                }
            }
            return seqs;
        }
    }

    private static final class PrefetchSlot {
        final CountDownLatch latch = new CountDownLatch(1);
        volatile byte[] data;
        volatile String contentType = "video/mp2t";
        volatile boolean ok = false;
    }

    private final XeExoBridge bridge;
    private final Map<String, String> vodPlaylists = new ConcurrentHashMap<>();
    private final Map<String, VodSessionMeta> vodSessions = new ConcurrentHashMap<>();
    private final Map<String, LiveSessionMeta> liveSessions = new ConcurrentHashMap<>();
    private final Map<String, PrefetchSlot> vodCache = new ConcurrentHashMap<>();
    private final Map<String, PrefetchSlot> liveCache = new ConcurrentHashMap<>();
    private final Map<String, Boolean> activeSessions = new ConcurrentHashMap<>();
    private final Map<String, String> clearKeyResponses = new ConcurrentHashMap<>();
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final ExecutorService prefetchExecutor = Executors.newFixedThreadPool(4);

    private ServerSocket serverSocket;
    private volatile boolean running;
    private int port = 0;

    static {
        try {
            System.setProperty("http.keepAlive", "true");
            System.setProperty("http.maxConnections", "12");
        } catch (Throwable ignored) {}
    }

    public XeLocalHlsServer(XeExoBridge bridge) {
        this.bridge = bridge;
    }

    public synchronized int start() throws IOException {
        if (running && port > 0) return port;
        serverSocket = new ServerSocket(0, 32, InetAddress.getByName("127.0.0.1"));
        port = serverSocket.getLocalPort();
        running = true;
        Thread acceptThread = new Thread(this::acceptLoop, "xe-hls-accept");
        acceptThread.setDaemon(true);
        acceptThread.start();
        return port;
    }

    public int getPort() {
        return port;
    }

    public String getBaseUrl() {
        return port > 0 ? ("http://127.0.0.1:" + port) : "";
    }

    public void registerVodPlaylist(String sid, String m3u8Content) {
        if (sid == null) return;
        activeSessions.put(sid, Boolean.TRUE);
        if (m3u8Content != null) {
            vodPlaylists.put(sid, m3u8Content);
        }
    }

    public void registerVodSession(String sid, String configJson) {
        if (sid == null || configJson == null) return;
        try {
            JSONObject cfg = new JSONObject(configJson);
            String m3u8 = cfg.optString("m3u8", "");
            registerVodPlaylist(sid, m3u8);

            JSONArray segArr = cfg.optJSONArray("segments");
            if (segArr != null && segArr.length() > 0) {
                int len = segArr.length();
                long[] starts = new long[len];
                long[] ends = new long[len];
                for (int i = 0; i < len; i++) {
                    JSONArray pair = segArr.optJSONArray(i);
                    if (pair != null && pair.length() >= 2) {
                        starts[i] = pair.optLong(0, -1L);
                        ends[i] = pair.optLong(1, -1L);
                    } else {
                        starts[i] = -1L;
                        ends[i] = -1L;
                    }
                }
                VodSessionMeta meta = new VodSessionMeta(
                        cfg.optString("url", ""),
                        cfg.optString("host", ""),
                        cfg.optJSONObject("headers"),
                        cfg.optLong("startedAt", System.currentTimeMillis()),
                        cfg.optLong("expiredSec", 0L),
                        starts,
                        ends);
                vodSessions.put(sid, meta);

                int startIdx = Math.max(0, Math.min(len - 1, cfg.optInt("startIdx", 0)));
                scheduleVodPrefetch(sid, startIdx);
                if (startIdx + 1 < len) scheduleVodPrefetch(sid, startIdx + 1);
            }
        } catch (Exception e) {
            Log.w(TAG, "Error registerVodSession: " + e.getMessage());
        }
    }

    public void warmUrlAsync(final String url, final String headersJson) {
        if (url == null || url.isEmpty()) return;
        prefetchExecutor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                JSONObject headers = (headersJson != null && !headersJson.isEmpty()) ? new JSONObject(headersJson) : null;
                conn = openUpstream(url, headers, "GET", 0L, 16383L);
                int status = conn.getResponseCode();
                if (status == 200 || status == 206) {
                    try (InputStream in = conn.getInputStream()) {
                        byte[] buf = new byte[8192];
                        int total = 0;
                        int n;
                        while (total < 16384 && (n = in.read(buf)) != -1) {
                            total += n;
                        }
                    }
                }
            } catch (Throwable ignored) {
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    public void fetchBinaryAsync(final int reqId, final String url, final String headersJson) {
        executor.execute(() -> {
            HttpURLConnection conn = null;
            int status = 0;
            try {
                JSONObject headers = (headersJson != null && !headersJson.isEmpty()) ? new JSONObject(headersJson) : null;
                conn = openUpstream(url, headers, "GET", -1L, -1L);
                status = conn.getResponseCode();
                String ct = conn.getContentType();
                boolean looksHtml = ct != null && ct.toLowerCase().contains("text/html");
                if ((status == 200 || status == 206) && !looksHtml) {
                    byte[] bytes;
                    try (InputStream in = conn.getInputStream()) {
                        bytes = readAllBytes(in, 4 * 1024 * 1024);
                    }
                    String b64 = Base64.encodeToString(bytes, Base64.NO_WRAP);
                    bridge.emitBinaryCallback(reqId, b64, "", status);
                    return;
                }
                bridge.emitBinaryCallback(reqId, "", "HTTP " + status, status);
            } catch (Throwable t) {
                bridge.emitBinaryCallback(reqId, "", t.getMessage() != null ? t.getMessage() : "Error red", status);
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    public void registerLiveSession(String sid) {
        if (sid == null) return;
        activeSessions.put(sid, Boolean.TRUE);
        liveSessions.putIfAbsent(sid, new LiveSessionMeta("", null, System.currentTimeMillis(), 0L));
    }

    public void registerLiveSession(String sid, String configJson) {
        if (sid == null) return;
        activeSessions.put(sid, Boolean.TRUE);
        if (configJson == null || configJson.isEmpty()) {
            registerLiveSession(sid);
            return;
        }
        try {
            JSONObject cfg = new JSONObject(configJson);
            String mUrl = cfg.optString("manifestUrl", "");
            JSONObject hdrs = cfg.optJSONObject("headers");
            long startedAt = cfg.optLong("startedAt", System.currentTimeMillis());
            long expiredSec = cfg.optLong("expiredSec", 0L);
            LiveSessionMeta existing = liveSessions.get(sid);
            if (existing != null) {
                if (!mUrl.isEmpty()) existing.manifestUrl = mUrl;
                if (hdrs != null) {
                    existing.lastHeaders = hdrs;
                    existing.lastHeadersAt = System.currentTimeMillis();
                }
                existing.startedAt = startedAt;
                if (expiredSec > 0) existing.expiredSec = expiredSec;
            } else {
                liveSessions.put(sid, new LiveSessionMeta(mUrl, hdrs, startedAt, expiredSec));
            }
        } catch (Exception e) {
            Log.w(TAG, "Error registerLiveSession config: " + e.getMessage());
            registerLiveSession(sid);
        }
    }

    public String registerClearKey(String id, String jwkJson) {
        if (id == null || id.isEmpty() || jwkJson == null || jwkJson.isEmpty()) return "";
        if (clearKeyResponses.size() > 32) {
            clearKeyResponses.clear();
        }
        clearKeyResponses.put(id, jwkJson);
        String base = getBaseUrl();
        return base.isEmpty() ? "" : (base + "/clearkey/" + id + ".json");
    }

    public void clearSession(String sid) {
        if (sid == null) return;
        activeSessions.remove(sid);
        vodPlaylists.remove(sid);
        vodSessions.remove(sid);
        liveSessions.remove(sid);
        clearCachePrefix(vodCache, sid + ":");
        clearCachePrefix(liveCache, sid + "|");
    }

    public void clearAllSessions() {
        activeSessions.clear();
        vodPlaylists.clear();
        vodSessions.clear();
        liveSessions.clear();
        vodCache.clear();
        liveCache.clear();
    }

    private static void clearCachePrefix(Map<String, PrefetchSlot> cache, String prefix) {
        for (String key : cache.keySet()) {
            if (key.startsWith(prefix)) cache.remove(key);
        }
    }

    public boolean isSessionActive(String sid) {
        return sid != null && Boolean.TRUE.equals(activeSessions.get(sid));
    }

    public synchronized void stop() {
        running = false;
        clearAllSessions();
        if (serverSocket != null) {
            try { serverSocket.close(); } catch (IOException ignored) {}
            serverSocket = null;
        }
        executor.shutdownNow();
        prefetchExecutor.shutdownNow();
    }

    private void acceptLoop() {
        while (running && serverSocket != null && !serverSocket.isClosed()) {
            try {
                final Socket client = serverSocket.accept();
                client.setTcpNoDelay(true);
                client.setSoTimeout(30000);
                executor.execute(() -> handleClient(client));
            } catch (IOException e) {
                if (running) Log.w(TAG, "Accept error: " + e.getMessage());
            }
        }
    }

    private void handleClient(Socket client) {
        try (Socket sock = client;
             InputStream in = new BufferedInputStream(sock.getInputStream());
             OutputStream out = new BufferedOutputStream(sock.getOutputStream())) {

            String requestLine = readLine(in);
            if (requestLine == null || requestLine.isEmpty()) return;
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) {
                sendText(out, 400, "Bad Request", "text/plain", "Bad Request");
                return;
            }
            String method = parts[0].toUpperCase();
            String rawTarget = parts[1];

            long rangeStart = -1L;
            long rangeEnd = -1L;
            String rangeHeader = "";
            int bodyLen = 0;
            while (true) {
                String line = readLine(in);
                if (line == null || line.isEmpty()) break;
                int colon = line.indexOf(':');
                if (colon > 0) {
                    String hName = line.substring(0, colon).trim();
                    if ("content-length".equalsIgnoreCase(hName)) {
                        try { bodyLen = Integer.parseInt(line.substring(colon + 1).trim()); } catch (NumberFormatException ignored) {}
                    }
                    if ("range".equalsIgnoreCase(hName)) {
                        String hVal = line.substring(colon + 1).trim();
                        rangeHeader = hVal;
                        Matcher rm = RANGE_HEADER_PATTERN.matcher(hVal);
                        if (rm.matches()) {
                            String sStr = rm.group(1);
                            String eStr = rm.group(2);
                            try {
                                if (sStr != null && !sStr.isEmpty()) {
                                    rangeStart = Long.parseLong(sStr);
                                    rangeEnd = (eStr != null && !eStr.isEmpty()) ? Long.parseLong(eStr) : -1L;
                                }
                            } catch (NumberFormatException ignored) {}
                        }
                    }
                }
            }

            // ExoPlayer pide las claves ClearKey con POST: se lee y descarta el cuerpo.
            boolean clearKeyPost = "POST".equals(method) && rawTarget.startsWith("/clearkey/");
            if (clearKeyPost) {
                for (int i = 0; i < Math.min(bodyLen, 65536); i++) {
                    if (in.read() < 0) break;
                }
            }

            if (!"GET".equals(method) && !"HEAD".equals(method) && !clearKeyPost) {
                sendText(out, 405, "Method Not Allowed", "text/plain", "Method Not Allowed");
                return;
            }

            boolean headOnly = "HEAD".equals(method);
            String path = rawTarget;
            String query = "";
            int qIdx = rawTarget.indexOf('?');
            if (qIdx >= 0) {
                path = rawTarget.substring(0, qIdx);
                query = rawTarget.substring(qIdx + 1);
            }

            if (path.startsWith("/clearkey/") && path.endsWith(".json")) {
                String ckId = path.substring("/clearkey/".length(), path.length() - ".json".length());
                String ckJson = clearKeyResponses.get(ckId);
                if (ckJson == null) {
                    sendText(out, 404, "Not Found", "text/plain", "ClearKey not found");
                    return;
                }
                sendText(out, 200, "OK", "application/json", headOnly ? "" : ckJson,
                        ckJson.getBytes(StandardCharsets.UTF_8).length);
                return;
            }

            if (path.startsWith("/vod/") && path.endsWith("/stream.ts")) {
                String sid = path.substring("/vod/".length(), path.length() - "/stream.ts".length());
                serveVodStream(sid, rangeHeader, headOnly, out);
                return;
            }

            if (path.startsWith("/vod/") && path.endsWith("/playlist.m3u8")) {
                String sid = path.substring("/vod/".length(), path.length() - "/playlist.m3u8".length());
                String body = vodPlaylists.get(sid);
                if (body == null) {
                    sendText(out, 404, "Not Found", "text/plain", "Playlist not found");
                    return;
                }
                sendText(out, 200, "OK", "application/vnd.apple.mpegurl", headOnly ? "" : body,
                        body.getBytes(StandardCharsets.UTF_8).length);
                return;
            }

            if (path.startsWith("/vod/") && path.contains("/seg/") && path.endsWith(".ts")) {
                int segPos = path.indexOf("/seg/");
                String sid = path.substring("/vod/".length(), segPos);
                String idxStr = path.substring(segPos + 5, path.length() - 3);
                int segIdx;
                try {
                    segIdx = Integer.parseInt(idxStr);
                } catch (NumberFormatException nfe) {
                    sendText(out, 400, "Bad Request", "text/plain", "Invalid segment index");
                    return;
                }
                serveVodSegment(sid, segIdx, headOnly, rangeStart, rangeEnd, out);
                return;
            }

            if (path.startsWith("/live/") && path.endsWith("/playlist.m3u8")) {
                String sid = path.substring("/live/".length(), path.length() - "/playlist.m3u8".length());
                String overrideUrl = decodeQueryParam(query, "u");
                serveLivePlaylist(sid, overrideUrl, headOnly, out);
                return;
            }

            if (path.startsWith("/live/") && path.endsWith("/seg")) {
                String sid = path.substring("/live/".length(), path.length() - "/seg".length());
                String targetUrl = decodeQueryParam(query, "u");
                if (targetUrl == null || targetUrl.isEmpty()) {
                    sendText(out, 400, "Bad Request", "text/plain", "Missing segment target");
                    return;
                }
                serveLiveSegment(sid, targetUrl, headOnly, rangeStart, rangeEnd, out);
                return;
            }

            sendText(out, 404, "Not Found", "text/plain", "Unknown endpoint");
        } catch (Throwable t) {
            String msg = t.getMessage();
            if (msg != null && !msg.contains("Broken pipe") && !msg.contains("Connection reset")) {
                Log.w(TAG, "Client handler error: " + msg);
            }
        }
    }

    private void scheduleVodPrefetch(final String sid, final int segIdx) {
        if (!isSessionActive(sid)) return;
        final VodSessionMeta meta = vodSessions.get(sid);
        if (meta == null || segIdx < 0 || segIdx >= meta.segStarts.length || meta.needsRenew()) return;
        final long start = meta.segStarts[segIdx];
        final long end = meta.segEnds[segIdx];
        if (start < 0 || end < start || (end - start + 1) > MAX_PREFETCH_SEG_BYTES) return;

        final String key = sid + ":" + segIdx;
        if (vodCache.containsKey(key)) return;
        final PrefetchSlot slot = new PrefetchSlot();
        if (vodCache.putIfAbsent(key, slot) != null) return;

        // Limpia segmentos ya leídos antiguos para mantener bajo consumo de memoria
        for (String existing : vodCache.keySet()) {
            if (existing.startsWith(sid + ":")) {
                try {
                    int idx = Integer.parseInt(existing.substring(sid.length() + 1));
                    if (idx < segIdx - 1 || idx > segIdx + 3) {
                        vodCache.remove(existing);
                    }
                } catch (Exception ignored) {}
            }
        }

        prefetchExecutor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                if (!isSessionActive(sid)) return;
                conn = openUpstream(meta.url, meta.headers, "GET", start, end);
                int status = conn.getResponseCode();
                String ct = conn.getContentType();
                boolean looksHtml = ct != null && ct.toLowerCase().contains("text/html");
                if ((status == 200 || status == 206) && !looksHtml) {
                    byte[] bytes;
                    try (InputStream in = conn.getInputStream()) {
                        bytes = readAllBytes(in, (int) MAX_PREFETCH_SEG_BYTES);
                    }
                    if (bytes.length > 0 && isSessionActive(sid)) {
                        slot.data = bytes;
                        slot.ok = true;
                    }
                }
            } catch (Throwable ignored) {
            } finally {
                if (conn != null) conn.disconnect();
                slot.latch.countDown();
                if (!slot.ok) {
                    vodCache.remove(key, slot);
                }
            }
        });
    }

    private void serveVodSegment(String sid, int segIdx, boolean headOnly, long reqRangeStart, long reqRangeEnd, OutputStream out) throws IOException {
        if (!isSessionActive(sid)) {
            sendText(out, 410, "Gone", "text/plain", "Session stopped");
            return;
        }

        VodSessionMeta meta = vodSessions.get(sid);
        if (!headOnly && meta != null) {
            if (segIdx + 1 < meta.segStarts.length) scheduleVodPrefetch(sid, segIdx + 1);
            if (segIdx + 2 < meta.segStarts.length) scheduleVodPrefetch(sid, segIdx + 2);
        }

        String cacheKey = sid + ":" + segIdx;
        String failedHost = "";
        if (!headOnly) {
            PrefetchSlot slot = vodCache.get(cacheKey);
            if (slot != null) {
                try {
                    slot.latch.await(22, TimeUnit.SECONDS);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
                if (slot.ok && slot.data != null && slot.data.length > 0) {
                    sendBytesRange(out, slot.contentType, slot.data, reqRangeStart, reqRangeEnd);
                    return;
                }
                failedHost = (meta != null && meta.host != null && !meta.host.isEmpty())
                        ? meta.host
                        : "prefetch_failed";
            }
        }

        int lastStatus = 502;
        boolean clientSentRange = (reqRangeStart >= 0);

        for (int attempt = 0; attempt < 3; attempt++) {
            if (!isSessionActive(sid)) {
                sendText(out, 410, "Gone", "text/plain", "Session stopped");
                return;
            }

            String url = "";
            long start = -1L;
            long end = -1L;
            String host = "";
            JSONObject headers = null;

            boolean canUseDirectMeta = attempt == 0
                    && failedHost.isEmpty()
                    && meta != null
                    && !meta.needsRenew()
                    && segIdx >= 0
                    && segIdx < meta.segStarts.length
                    && meta.segStarts[segIdx] >= 0;

            if (canUseDirectMeta) {
                url = meta.url;
                start = meta.segStarts[segIdx];
                end = meta.segEnds[segIdx];
                host = meta.host != null ? meta.host : "";
                headers = meta.headers;
            } else {
                JSONObject reqInfo = bridge.requestVodSegmentSync(sid, segIdx, failedHost);
                if (reqInfo == null) {
                    sendText(out, 504, "Gateway Timeout", "text/plain", "JS bridge timeout");
                    return;
                }
                String err = reqInfo.optString("error", "");
                url = reqInfo.optString("url", "");
                if (!err.isEmpty() || url.isEmpty()) {
                    if (attempt < 2) {
                        failedHost = reqInfo.optString("host", failedHost);
                        continue;
                    }
                    sendText(out, 502, "Bad Gateway", "text/plain", err.isEmpty() ? "Empty URL" : err);
                    return;
                }
                start = reqInfo.optLong("start", -1L);
                end = reqInfo.optLong("end", -1L);
                host = reqInfo.optString("host", "");
                headers = reqInfo.optJSONObject("headers");
                if (meta != null) {
                    meta.url = url;
                    meta.host = host;
                    meta.headers = headers;
                    meta.startedAt = System.currentTimeMillis();
                }
            }

            long effStart = start;
            long effEnd = end;
            if (clientSentRange && start >= 0) {
                effStart = start + reqRangeStart;
                if (reqRangeEnd >= reqRangeStart) {
                    long candidateEnd = start + reqRangeEnd;
                    effEnd = (end >= 0) ? Math.min(end, candidateEnd) : candidateEnd;
                }
            }

            HttpURLConnection conn = null;
            try {
                conn = openUpstream(url, headers, headOnly ? "HEAD" : "GET", effStart, effEnd);
                int status = conn.getResponseCode();
                lastStatus = status;
                String ct = conn.getContentType();
                boolean looksHtml = ct != null && ct.toLowerCase().contains("text/html");

                if ((status == 200 || status == 206) && !looksHtml) {
                    long len = getContentLengthSafe(conn);
                    if (len < 0 && effEnd >= effStart && effStart >= 0) {
                        len = (effEnd - effStart) + 1;
                    }
                    streamConnectionResponse(conn, out, "video/mp2t", len, headOnly, clientSentRange);
                    return;
                }

                failedHost = host.isEmpty() ? extractHost(url) : host;
                Log.w(TAG, "VOD seg " + segIdx + " status=" + status + " html=" + looksHtml + " host=" + failedHost);
            } catch (IOException ioe) {
                failedHost = host.isEmpty() ? extractHost(url) : host;
                Log.w(TAG, "VOD seg " + segIdx + " IO error attempt " + attempt + ": " + ioe.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        sendText(out, lastStatus >= 400 ? lastStatus : 502, "Upstream Error", "text/plain", "Segment failed");
    }

    private void serveLivePlaylist(String sid, String overrideUrl, boolean headOnly, OutputStream out) throws IOException {
        if (!isSessionActive(sid)) {
            sendText(out, 410, "Gone", "text/plain", "Session stopped");
            return;
        }
        LiveSessionMeta meta = liveSessions.get(sid);
        String failedHost = "";
        int lastStatus = 502;
        for (int attempt = 0; attempt < 3; attempt++) {
            if (!isSessionActive(sid)) {
                sendText(out, 410, "Gone", "text/plain", "Session stopped");
                return;
            }
            String url = "";
            JSONObject headers = null;
            boolean hasOverride = overrideUrl != null && !overrideUrl.isEmpty();

            boolean canUseRamMeta = attempt == 0
                    && failedHost.isEmpty()
                    && meta != null
                    && !meta.needsRenew()
                    && ((hasOverride && overrideUrl.startsWith("http")) || (!hasOverride && meta.manifestUrl != null && !meta.manifestUrl.isEmpty()))
                    && (System.currentTimeMillis() - meta.lastHeadersAt) < 3500L;

            if (canUseRamMeta) {
                url = hasOverride ? overrideUrl : meta.manifestUrl;
                headers = meta.lastHeaders;
            } else {
                JSONObject reqInfo = bridge.requestLiveSync(sid, "manifest", overrideUrl != null ? overrideUrl : "", failedHost);
                if (reqInfo == null) {
                    if (attempt < 2) {
                        failedHost = "renew";
                        continue;
                    }
                    sendText(out, 504, "Gateway Timeout", "text/plain", "JS live timeout");
                    return;
                }
                String err = reqInfo.optString("error", "");
                url = reqInfo.optString("url", "");
                if (!err.isEmpty() || url.isEmpty()) {
                    if (attempt < 2) {
                        failedHost = "renew";
                        continue;
                    }
                    sendText(out, 502, "Bad Gateway", "text/plain", err.isEmpty() ? "Empty live URL" : err);
                    return;
                }
                headers = reqInfo.optJSONObject("headers");
                if (meta != null && headers != null) {
                    if (!hasOverride) meta.manifestUrl = url;
                    meta.lastHeaders = headers;
                    meta.lastHeadersAt = System.currentTimeMillis();
                    long exp = reqInfo.optLong("expiredSec", 0L);
                    if (exp > 0) meta.expiredSec = exp;
                    if (!failedHost.isEmpty()) meta.startedAt = System.currentTimeMillis();
                }
            }

            HttpURLConnection conn = null;
            try {
                conn = openUpstream(url, headers, "GET", -1L, -1L);
                int status = conn.getResponseCode();
                lastStatus = status;
                String ct = conn.getContentType();
                boolean looksHtml = ct != null && ct.toLowerCase().contains("text/html");
                if (status >= 200 && status < 300 && !looksHtml) {
                    String finalUrl = conn.getURL() != null ? conn.getURL().toString() : url;
                    String rawBody = readAllUtf8(conn.getInputStream());
                    if (rawBody.trim().startsWith("<")) {
                        failedHost = extractHost(url);
                        continue;
                    }
                    List<String> prefetchTargets = new ArrayList<>();
                    String rewritten = rewriteM3u8(sid, finalUrl, rawBody, prefetchTargets);
                    if (!headOnly && !prefetchTargets.isEmpty()) {
                        scheduleLiveEdgePrefetch(sid, prefetchTargets);
                    }
                    byte[] bytes = rewritten.getBytes(StandardCharsets.UTF_8);
                    sendText(out, 200, "OK", "application/vnd.apple.mpegurl", headOnly ? "" : rewritten, bytes.length);
                    return;
                }
                String h = extractHost(url);
                failedHost = h.isEmpty() ? "renew" : h;
                Log.w(TAG, "Live manifest status=" + status + " host=" + failedHost);
            } catch (IOException ioe) {
                String h = extractHost(url);
                failedHost = h.isEmpty() ? "renew" : h;
                Log.w(TAG, "Live manifest IO attempt " + attempt + ": " + ioe.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        sendText(out, lastStatus >= 400 ? lastStatus : 502, "Upstream Error", "text/plain", "Manifest failed");
    }

    private void trimLiveCacheForSession(String sid, List<String> keepTargets) {
        String prefix = sid + "|";
        int count = 0;
        for (String k : liveCache.keySet()) {
            if (k.startsWith(prefix)) count++;
        }
        if (count <= 10) return;
        for (String k : liveCache.keySet()) {
            if (!k.startsWith(prefix)) continue;
            String target = k.substring(prefix.length());
            boolean keep = false;
            for (int i = 0; i < keepTargets.size(); i++) {
                if (target.equals(keepTargets.get(i))) {
                    keep = true;
                    break;
                }
            }
            if (!keep) {
                PrefetchSlot s = liveCache.get(k);
                if (s == null || s.latch.getCount() == 0) {
                    liveCache.remove(k);
                }
            }
        }
    }

    private void scheduleLiveEdgePrefetch(final String sid, final List<String> targets) {
        if (!isSessionActive(sid) || targets.isEmpty()) return;
        trimLiveCacheForSession(sid, targets);
        int start = Math.max(0, targets.size() - 3);
        for (int i = start; i < targets.size(); i++) {
            final String targetUrl = targets.get(i);
            final String key = sid + "|" + targetUrl;
            if (liveCache.containsKey(key)) continue;
            final PrefetchSlot slot = new PrefetchSlot();
            if (liveCache.putIfAbsent(key, slot) != null) continue;
            prefetchExecutor.execute(() -> {
                HttpURLConnection conn = null;
                try {
                    if (!isSessionActive(sid)) return;
                    LiveSessionMeta meta = liveSessions.get(sid);
                    String url = targetUrl;
                    JSONObject headers = (meta != null && !meta.needsRenew()) ? meta.lastHeaders : null;
                    if (headers == null) {
                        JSONObject reqInfo = bridge.requestLiveSync(sid, "segment", targetUrl, "");
                        if (reqInfo == null) return;
                        url = reqInfo.optString("url", "");
                        if (url.isEmpty()) return;
                        headers = reqInfo.optJSONObject("headers");
                        if (meta != null && headers != null) {
                            meta.lastHeaders = headers;
                            meta.lastHeadersAt = System.currentTimeMillis();
                        }
                    }
                    conn = openUpstream(url, headers, "GET", -1L, -1L);
                    int status = conn.getResponseCode();
                    String ct = conn.getContentType();
                    boolean looksHtml = ct != null && ct.toLowerCase().contains("text/html");
                    if (status >= 200 && status < 300 && !looksHtml) {
                        byte[] bytes;
                        try (InputStream in = conn.getInputStream()) {
                            bytes = readAllBytes(in, (int) MAX_PREFETCH_SEG_BYTES);
                        }
                        if (bytes.length > 0 && isSessionActive(sid)) {
                            slot.contentType = (ct != null && !ct.isEmpty()) ? ct : "video/mp2t";
                            slot.data = bytes;
                            slot.ok = true;
                        }
                    }
                } catch (Throwable ignored) {
                } finally {
                    if (conn != null) conn.disconnect();
                    slot.latch.countDown();
                    if (!slot.ok) liveCache.remove(key, slot);
                }
            });
        }
    }

    private void serveLiveSegment(String sid, String targetUrl, boolean headOnly, long reqRangeStart, long reqRangeEnd, OutputStream out) throws IOException {
        if (!isSessionActive(sid)) {
            sendText(out, 410, "Gone", "text/plain", "Session stopped");
            return;
        }
        if (!headOnly) {
            PrefetchSlot cached = liveCache.get(sid + "|" + targetUrl);
            if (cached != null) {
                try {
                    cached.latch.await(10, TimeUnit.SECONDS);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
                if (cached.ok && cached.data != null && cached.data.length > 0) {
                    sendBytesRange(out, cached.contentType, cached.data, reqRangeStart, reqRangeEnd);
                    return;
                }
            }
        }

        LiveSessionMeta meta = liveSessions.get(sid);
        String failedHost = "";
        int lastStatus = 502;
        boolean clientSentRange = (reqRangeStart >= 0);

        for (int attempt = 0; attempt < 3; attempt++) {
            if (!isSessionActive(sid)) {
                sendText(out, 410, "Gone", "text/plain", "Session stopped");
                return;
            }
            String url = "";
            JSONObject headers = null;
            boolean canUseRamMeta = attempt == 0
                    && failedHost.isEmpty()
                    && meta != null
                    && !meta.needsRenew()
                    && targetUrl.startsWith("http");

            if (canUseRamMeta) {
                url = targetUrl;
                headers = meta.lastHeaders;
            } else {
                JSONObject reqInfo = bridge.requestLiveSync(sid, "segment", targetUrl, failedHost);
                if (reqInfo == null) {
                    if (attempt < 2) {
                        failedHost = "renew";
                        continue;
                    }
                    sendText(out, 504, "Gateway Timeout", "text/plain", "JS live seg timeout");
                    return;
                }
                String err = reqInfo.optString("error", "");
                url = reqInfo.optString("url", "");
                if (!err.isEmpty() || url.isEmpty()) {
                    failedHost = "renew";
                    continue;
                }
                headers = reqInfo.optJSONObject("headers");
                if (meta != null && headers != null) {
                    meta.lastHeaders = headers;
                    meta.lastHeadersAt = System.currentTimeMillis();
                    long exp = reqInfo.optLong("expiredSec", 0L);
                    if (exp > 0) meta.expiredSec = exp;
                    if (!failedHost.isEmpty()) meta.startedAt = System.currentTimeMillis();
                }
            }

            HttpURLConnection conn = null;
            try {
                conn = openUpstream(url, headers, headOnly ? "HEAD" : "GET", reqRangeStart, reqRangeEnd);
                int status = conn.getResponseCode();
                lastStatus = status;
                String ct = conn.getContentType();
                boolean looksHtml = ct != null && ct.toLowerCase().contains("text/html");
                if (status >= 200 && status < 300 && !looksHtml) {
                    String respCt = (ct != null && !ct.isEmpty()) ? ct : "video/mp2t";
                    streamConnectionResponse(conn, out, respCt, getContentLengthSafe(conn), headOnly, clientSentRange);
                    return;
                }
                String h = extractHost(url);
                failedHost = h.isEmpty() ? "renew" : h;
            } catch (IOException ioe) {
                String h = extractHost(url);
                failedHost = h.isEmpty() ? "renew" : h;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        sendText(out, lastStatus >= 400 ? lastStatus : 502, "Upstream Error", "text/plain", "Live segment failed");
    }

    private String rewriteM3u8(String sid, String baseUrl, String rawBody, List<String> segTargetsOut) {
        String base = getBaseUrl();
        String normalized = rawBody.replace("\r\n", "\n").replace("\r", "\n");
        String[] lines = normalized.split("\n");
        boolean isMasterOrAdvanced = normalized.contains("#EXT-X-STREAM-INF")
                || normalized.contains("#EXT-X-MAP:")
                || normalized.contains("#EXT-X-KEY:")
                || normalized.contains("#EXT-X-SESSION-KEY:")
                || normalized.contains("#EXT-X-BYTERANGE:");

        URI baseUri;
        try {
            baseUri = URI.create(baseUrl);
        } catch (Exception e) {
            return rawBody;
        }

        if (!isMasterOrAdvanced) {
            double headDur = 4.0;
            double curDur = 4.0;
            boolean isLive = true;
            boolean nextDisc = false;
            List<String> segUris = new ArrayList<>();
            List<Double> segDurs = new ArrayList<>();
            List<Boolean> segDiscs = new ArrayList<>();

            for (String line : lines) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) continue;
                if (trimmed.startsWith("#EXT-X-TARGETDURATION:")) {
                    try {
                        headDur = Math.max(2.0, Double.parseDouble(trimmed.substring("#EXT-X-TARGETDURATION:".length()).trim()));
                    } catch (Exception ignored) {}
                } else if (trimmed.startsWith("#EXTINF:")) {
                    try {
                        String val = trimmed.substring("#EXTINF:".length());
                        int comma = val.indexOf(',');
                        if (comma >= 0) val = val.substring(0, comma);
                        curDur = Math.max(0.2, Double.parseDouble(val.trim()));
                    } catch (Exception ignored) {
                        curDur = headDur;
                    }
                } else if ("#EXT-X-ENDLIST".equals(trimmed)) {
                    isLive = false;
                } else if ("#EXT-X-DISCONTINUITY".equals(trimmed)) {
                    nextDisc = true;
                } else if (!trimmed.startsWith("#")) {
                    String abs = resolveUri(baseUri, trimmed);
                    segUris.add(abs);
                    segDurs.add(curDur);
                    segDiscs.add(nextDisc);
                    nextDisc = false;
                    curDur = headDur;
                }
            }

            if (!segUris.isEmpty()) {
                LiveSessionMeta meta = liveSessions.get(sid);
                int[] seqs = meta != null ? meta.assignSequences(segUris) : null;
                int startSeq = (seqs != null && seqs.length > 0) ? seqs[0] : 0;
                StringBuilder out = new StringBuilder(normalized.length() + 512);
                out.append("#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:")
                        .append((int) Math.ceil(headDur))
                        .append("\n#EXT-X-MEDIA-SEQUENCE:")
                        .append(startSeq)
                        .append('\n');
                for (int i = 0; i < segUris.size(); i++) {
                    String abs = segUris.get(i);
                    if (segDiscs.get(i)) out.append("#EXT-X-DISCONTINUITY\n");
                    out.append("#EXTINF:").append(String.format(java.util.Locale.US, "%.3f", segDurs.get(i))).append(",\n");
                    if (segTargetsOut != null) segTargetsOut.add(abs);
                    out.append(base).append("/live/").append(sid).append("/seg?u=").append(encodeUrlParam(abs)).append('\n');
                }
                if (!isLive) out.append("#EXT-X-ENDLIST\n");
                return out.toString();
            }
        }

        StringBuilder sb = new StringBuilder(rawBody.length() + 512);
        boolean nextIsVariant = false;
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) {
                sb.append('\n');
                continue;
            }
            if (trimmed.startsWith("#")) {
                if (trimmed.startsWith("#EXT-X-STREAM-INF")) {
                    nextIsVariant = true;
                }
                if (trimmed.contains("URI=\"") || trimmed.contains("URI='")) {
                    boolean isMediaPlaylistTag = trimmed.startsWith("#EXT-X-MEDIA")
                            || trimmed.startsWith("#EXT-X-I-FRAME-STREAM-INF");
                    Matcher m = URI_ATTR_PATTERN.matcher(trimmed);
                    StringBuffer tagBuf = new StringBuffer();
                    while (m.find()) {
                        String rawUri = m.group(1);
                        String abs = resolveUri(baseUri, rawUri);
                        String encoded = encodeUrlParam(abs);
                        String proxied = isMediaPlaylistTag
                                ? (base + "/live/" + sid + "/playlist.m3u8?u=" + encoded)
                                : (base + "/live/" + sid + "/seg?u=" + encoded);
                        m.appendReplacement(tagBuf, Matcher.quoteReplacement("URI=\"" + proxied + "\""));
                    }
                    m.appendTail(tagBuf);
                    sb.append(tagBuf.toString()).append('\n');
                } else {
                    sb.append(line).append('\n');
                }
                continue;
            }

            String abs = resolveUri(baseUri, trimmed);
            String encoded = encodeUrlParam(abs);
            boolean looksPlaylist = nextIsVariant || abs.toLowerCase().contains(".m3u8");
            nextIsVariant = false;
            if (looksPlaylist) {
                sb.append(base).append("/live/").append(sid).append("/playlist.m3u8?u=").append(encoded).append('\n');
            } else {
                if (segTargetsOut != null) segTargetsOut.add(abs);
                sb.append(base).append("/live/").append(sid).append("/seg?u=").append(encoded).append('\n');
            }
        }
        return sb.toString();
    }

    private static String resolveUri(URI baseUri, String ref) {
        try {
            return baseUri.resolve(ref).toString();
        } catch (Exception e) {
            return ref;
        }
    }

    /**
     * Película completa como un solo archivo .ts con soporte Range. En modo progresivo ExoPlayer
     * expone todas las pistas de audio; por HLS solo deja una por códec.
     */
    private void serveVodStream(String sid, String range, boolean headOnly, OutputStream out) throws IOException {
        VodSessionMeta meta = vodSessions.get(sid);
        if (!isSessionActive(sid) || meta == null || meta.segStarts.length == 0) {
            sendText(out, 410, "Gone", "text/plain", "Session stopped");
            return;
        }
        final long base = meta.segStarts[0];
        final long total = meta.segEnds[meta.segEnds.length - 1] - base + 1;
        long from = 0;
        long to = total - 1;
        boolean partial = false;
        if (range.startsWith("bytes=")) {
            try {
                String[] r = range.substring(6).split("-", 2);
                from = Long.parseLong(r[0].trim());
                if (r.length > 1 && !r[1].trim().isEmpty()) to = Math.min(to, Long.parseLong(r[1].trim()));
                partial = true;
            } catch (NumberFormatException ignored) {}
        }
        if (total <= 0 || from < 0 || from > to) {
            sendText(out, 416, "Range Not Satisfiable", "text/plain", "Bad range");
            return;
        }

        StringBuilder hdr = new StringBuilder();
        hdr.append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
        hdr.append("Content-Type: video/mp2t\r\n");
        hdr.append("Accept-Ranges: bytes\r\n");
        hdr.append("Content-Length: ").append(to - from + 1).append("\r\n");
        if (partial) {
            hdr.append("Content-Range: bytes ").append(from).append('-').append(to).append('/').append(total).append("\r\n");
        }
        hdr.append("Cache-Control: no-store\r\n");
        hdr.append("Connection: close\r\n\r\n");
        out.write(hdr.toString().getBytes(StandardCharsets.US_ASCII));
        out.flush();
        if (headOnly) return;

        long pos = base + from;
        final long last = base + to;
        String failedHost = "";
        int failures = 0;
        byte[] buf = new byte[65536];
        int idx = 0;
        while (pos <= last && isSessionActive(sid)) {
            while (idx < meta.segEnds.length - 1 && meta.segEnds[idx] < pos) idx++;
            long segEnd = Math.min(last, meta.segEnds[idx]);
            if (segEnd < pos) return;
            if (!failedHost.isEmpty() || meta.needsRenew()) {
                JSONObject info = bridge.requestVodSegmentSync(sid, idx, failedHost);
                if (info != null && !info.optString("url", "").isEmpty()) {
                    meta.url = info.optString("url", "");
                    meta.host = info.optString("host", "");
                    meta.headers = info.optJSONObject("headers");
                    meta.startedAt = System.currentTimeMillis();
                    failedHost = "";
                }
            }
            HttpURLConnection conn = null;
            InputStream in = null;
            try {
                try {
                    conn = openUpstream(meta.url, meta.headers, "GET", pos, segEnd);
                    String ct = conn.getContentType();
                    if (conn.getResponseCode() != 206 || (ct != null && ct.toLowerCase().contains("text/html"))) {
                        throw new IOException("status " + conn.getResponseCode());
                    }
                    in = conn.getInputStream();
                } catch (IOException upstream) {
                    if (++failures > 3) return;
                    failedHost = extractHost(meta.url);
                    continue;
                }
                while (pos <= segEnd) {
                    int n;
                    try {
                        n = in.read(buf, 0, (int) Math.min(buf.length, segEnd - pos + 1));
                    } catch (IOException upstream) {
                        n = -1;
                    }
                    if (n < 0) break;
                    out.write(buf, 0, n); // si ExoPlayer cierra (salto o salida), la excepción corta aquí
                    pos += n;
                    failures = 0;
                }
                if (pos <= segEnd) {
                    if (++failures > 3) return;
                    failedHost = extractHost(meta.url);
                }
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        out.flush();
    }

    private HttpURLConnection openUpstream(String rawUrl, JSONObject headers, String method, long start, long end) throws IOException {
        HttpURLConnection conn = (HttpURLConnection) new URL(rawUrl).openConnection();
        conn.setRequestMethod(method);
        conn.setConnectTimeout(8000);
        conn.setReadTimeout(22000);
        conn.setInstanceFollowRedirects(true);
        conn.setUseCaches(false);
        boolean hasRangeHdr = false;
        boolean hasAcceptEnc = false;
        if (headers != null) {
            Iterator<String> keys = headers.keys();
            while (keys.hasNext()) {
                String k = keys.next();
                String v = headers.optString(k, "");
                if (!v.isEmpty()) {
                    conn.setRequestProperty(k, v);
                    if ("range".equalsIgnoreCase(k)) hasRangeHdr = true;
                    if ("accept-encoding".equalsIgnoreCase(k)) hasAcceptEnc = true;
                }
            }
        }
        if (!hasAcceptEnc && start >= 0) {
            conn.setRequestProperty("Accept-Encoding", "identity");
        }
        if (!hasRangeHdr && start >= 0) {
            if (end >= start) {
                conn.setRequestProperty("Range", "bytes=" + start + "-" + end);
            } else {
                conn.setRequestProperty("Range", "bytes=" + start + "-");
            }
        }
        conn.connect();
        return conn;
    }

    private static long getContentLengthSafe(HttpURLConnection conn) {
        try {
            String raw = conn.getHeaderField("Content-Length");
            if (raw != null && !raw.isEmpty()) {
                return Long.parseLong(raw.trim());
            }
        } catch (Exception ignored) {}
        return conn.getContentLength();
    }

    private static void sendBytesRange(OutputStream out, String contentType, byte[] data, long reqStart, long reqEnd) throws IOException {
        int total = data.length;
        if (reqStart >= 0) {
            if (reqStart >= total) {
                StringBuilder errHdr = new StringBuilder();
                errHdr.append("HTTP/1.1 416 Range Not Satisfiable\r\n");
                errHdr.append("Content-Range: bytes */").append(total).append("\r\n");
                errHdr.append("Content-Length: 0\r\n");
                errHdr.append("Connection: close\r\n\r\n");
                out.write(errHdr.toString().getBytes(StandardCharsets.US_ASCII));
                out.flush();
                return;
            }
            int s = (int) reqStart;
            int e = (reqEnd >= reqStart && reqEnd < total) ? (int) reqEnd : (total - 1);
            int len = (e - s) + 1;
            StringBuilder hdr = new StringBuilder();
            hdr.append("HTTP/1.1 206 Partial Content\r\n");
            hdr.append("Content-Type: ").append(contentType).append("\r\n");
            hdr.append("Content-Range: bytes ").append(s).append('-').append(e).append('/').append(total).append("\r\n");
            hdr.append("Content-Length: ").append(len).append("\r\n");
            hdr.append("Accept-Ranges: bytes\r\n");
            hdr.append("Cache-Control: no-store\r\n");
            hdr.append("Connection: close\r\n\r\n");
            out.write(hdr.toString().getBytes(StandardCharsets.US_ASCII));
            out.write(data, s, len);
            out.flush();
            return;
        }
        sendBytes(out, contentType, data);
    }

    private static void sendBytes(OutputStream out, String contentType, byte[] data) throws IOException {
        StringBuilder hdr = new StringBuilder();
        hdr.append("HTTP/1.1 200 OK\r\n");
        hdr.append("Content-Type: ").append(contentType).append("\r\n");
        hdr.append("Content-Length: ").append(data.length).append("\r\n");
        hdr.append("Accept-Ranges: bytes\r\n");
        hdr.append("Cache-Control: no-store\r\n");
        hdr.append("Connection: close\r\n\r\n");
        out.write(hdr.toString().getBytes(StandardCharsets.US_ASCII));
        out.write(data);
        out.flush();
    }

    private static void streamConnectionResponse(HttpURLConnection conn, OutputStream out, String contentType, long contentLength, boolean headOnly, boolean clientSentRange) throws IOException {
        int upstreamCode = 200;
        String upstreamRange = null;
        try {
            upstreamCode = conn.getResponseCode();
            upstreamRange = conn.getHeaderField("Content-Range");
        } catch (Exception ignored) {}
        boolean isPartial = clientSentRange && ((upstreamCode == 206) || (upstreamRange != null && !upstreamRange.isEmpty()));
        StringBuilder hdr = new StringBuilder();
        hdr.append(isPartial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
        hdr.append("Content-Type: ").append(contentType).append("\r\n");
        if (isPartial && upstreamRange != null && !upstreamRange.isEmpty()) {
            hdr.append("Content-Range: ").append(upstreamRange).append("\r\n");
        }
        if (contentLength >= 0) {
            hdr.append("Content-Length: ").append(contentLength).append("\r\n");
        }
        hdr.append("Accept-Ranges: bytes\r\n");
        hdr.append("Cache-Control: no-store\r\n");
        hdr.append("Connection: close\r\n\r\n");
        out.write(hdr.toString().getBytes(StandardCharsets.US_ASCII));
        if (headOnly) {
            out.flush();
            return;
        }
        try (InputStream in = conn.getInputStream()) {
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
            }
        }
        out.flush();
    }

    private static void sendText(OutputStream out, int code, String reason, String contentType, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        sendText(out, code, reason, contentType, body, bytes.length);
    }

    private static void sendText(OutputStream out, int code, String reason, String contentType, String body, int contentLen) throws IOException {
        StringBuilder hdr = new StringBuilder();
        hdr.append("HTTP/1.1 ").append(code).append(' ').append(reason).append("\r\n");
        hdr.append("Content-Type: ").append(contentType).append("; charset=utf-8\r\n");
        hdr.append("Content-Length: ").append(contentLen).append("\r\n");
        hdr.append("Cache-Control: no-store\r\n");
        hdr.append("Connection: close\r\n\r\n");
        out.write(hdr.toString().getBytes(StandardCharsets.US_ASCII));
        if (body != null && !body.isEmpty()) {
            out.write(body.getBytes(StandardCharsets.UTF_8));
        }
        out.flush();
    }

    private static byte[] readAllBytes(InputStream in, int maxBytes) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream(32768);
        byte[] buf = new byte[32768];
        int total = 0;
        int n;
        while ((n = in.read(buf)) != -1) {
            if (maxBytes > 0 && total + n > maxBytes) {
                throw new IOException("Respuesta excede límite de memoria");
            }
            baos.write(buf, 0, n);
            total += n;
        }
        return baos.toByteArray();
    }

    private static String readAllUtf8(InputStream in) throws IOException {
        return new String(readAllBytes(in, 4 * 1024 * 1024), StandardCharsets.UTF_8);
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream(128);
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') break;
            if (b != '\r') baos.write(b);
        }
        if (b == -1 && baos.size() == 0) return null;
        return new String(baos.toByteArray(), StandardCharsets.ISO_8859_1);
    }

    private static String extractHost(String url) {
        try {
            URI u = URI.create(url);
            return u.getHost() != null ? u.getHost() : "";
        } catch (Exception e) {
            return "";
        }
    }

    private static String encodeUrlParam(String val) {
        return Base64.encodeToString(val.getBytes(StandardCharsets.UTF_8), Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
    }

    private static String decodeQueryParam(String query, String key) {
        if (query == null || query.isEmpty()) return null;
        String[] pairs = query.split("&");
        for (String pair : pairs) {
            int eq = pair.indexOf('=');
            if (eq > 0 && key.equals(pair.substring(0, eq))) {
                String val = pair.substring(eq + 1);
                try {
                    return new String(Base64.decode(val, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING), StandardCharsets.UTF_8);
                } catch (Exception ignored) {
                    return val;
                }
            }
        }
        return null;
    }
}

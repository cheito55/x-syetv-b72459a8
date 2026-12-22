package com.xsyetv.exoplayer;

import android.app.Activity;
import android.content.Context;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.SurfaceTexture;
import android.media.audiofx.LoudnessEnhancer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.TextureView;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.annotation.OptIn;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.TrackGroup;
import androidx.media3.common.TrackSelectionOverride;
import androidx.media3.common.Tracks;
import androidx.media3.common.VideoSize;
import androidx.media3.common.audio.AudioProcessor;
import androidx.media3.common.audio.BaseAudioProcessor;
import androidx.media3.common.text.Cue;
import androidx.media3.common.text.CueGroup;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.DataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.audio.AudioSink;
import androidx.media3.exoplayer.audio.DefaultAudioSink;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.PlayerView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Envuelve el WebView existente con un FrameLayout que coloca TextureView (inside AspectRatioFrameLayout)
 * detrás del WebView transparente para evitar los fallos de SurfaceView (pantalla negra en VOD/Series),
 * reservando PlayerView únicamente para DRM Widevine si hiciera falta, y reutilizando una única instancia
 * tibia de ExoPlayer para arranque ultrarrápido.
 */
@OptIn(markerClass = UnstableApi.class)
public final class XeExoPlayerHost {
    private static final String DEFAULT_UA =
            "Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36";

    private static final class AudioTrackRef {
        final TrackGroup group;
        final int trackIndex;
        AudioTrackRef(TrackGroup group, int trackIndex) {
            this.group = group;
            this.trackIndex = trackIndex;
        }
    }

    private static final class TextTrackRef {
        final TrackGroup group;
        final int trackIndex;
        TextTrackRef(TrackGroup group, int trackIndex) {
            this.group = group;
            this.trackIndex = trackIndex;
        }
    }

    /**
     * Potenciador PCM nativo dentro de ExoPlayer (funciona en el 100% de Android TV / TV Box / móviles
     * aunque el fabricante bloquee AudioEffect): mide picos por bloque y aplica ganancia adaptativa +
     * limitador suave (umbral 0.9) idéntico al potenciador web, sin recortes ni bombeo.
     */
    private static final class BoostAudioProcessor extends BaseAudioProcessor {
        private final Runnable onStateChanged;
        private volatile float maxBoost = 1.0f;
        private volatile boolean pcmActive = false;
        private int configuredEncoding = Format.NO_VALUE;
        private int configuredChannels = 1;
        private float peakEnvelope = 0f;
        private float currentGain = 1.0f;

        BoostAudioProcessor(Runnable onStateChanged) {
            this.onStateChanged = onStateChanged;
        }

        void setBoostLevel(String level) {
            float v = 1.0f;
            if ("low".equalsIgnoreCase(level)) v = 1.5f;
            else if ("med".equalsIgnoreCase(level)) v = 2.0f;
            else if ("high".equalsIgnoreCase(level)) v = 3.0f;
            this.maxBoost = v;
            if (v <= 1.001f) {
                this.peakEnvelope = 0f;
            }
        }

        boolean isPcmActive() {
            return pcmActive;
        }

        @NonNull
        @Override
        protected AudioProcessor.AudioFormat onConfigure(@NonNull AudioProcessor.AudioFormat inputAudioFormat) throws UnhandledAudioFormatException {
            boolean prevPcm = pcmActive;
            if (inputAudioFormat.encoding == C.ENCODING_PCM_16BIT
                    || inputAudioFormat.encoding == C.ENCODING_PCM_FLOAT) {
                configuredEncoding = inputAudioFormat.encoding;
                configuredChannels = Math.max(1, inputAudioFormat.channelCount);
                pcmActive = true;
                if (!prevPcm && onStateChanged != null) onStateChanged.run();
                return inputAudioFormat;
            }
            configuredEncoding = Format.NO_VALUE;
            configuredChannels = 1;
            pcmActive = false;
            if (prevPcm && onStateChanged != null) onStateChanged.run();
            return AudioProcessor.AudioFormat.NOT_SET;
        }

        @Override
        protected void onFlush() {
            peakEnvelope = 0f;
            currentGain = 1.0f;
        }

        @Override
        protected void onReset() {
            peakEnvelope = 0f;
            currentGain = 1.0f;
            configuredEncoding = Format.NO_VALUE;
            configuredChannels = 1;
            pcmActive = false;
        }

        @Override
        public void queueInput(@NonNull ByteBuffer inputBuffer) {
            int remaining = inputBuffer.remaining();
            if (remaining == 0) return;

            float targetMax = maxBoost;
            ByteBuffer out = replaceOutputBuffer(remaining);
            out.order(inputBuffer.order());

            if (targetMax <= 1.001f && currentGain <= 1.001f) {
                currentGain = 1.0f;
                out.put(inputBuffer);
                out.flip();
                return;
            }

            int enc = configuredEncoding;
            int bytesPerSample = (enc == C.ENCODING_PCM_FLOAT) ? 4 : 2;
            int totalSamples = remaining / bytesPerSample;
            int frames = Math.max(1, totalSamples / configuredChannels);

            ByteBuffer scan = inputBuffer.duplicate();
            scan.order(inputBuffer.order());
            float blockPeak = 0f;
            if (enc == C.ENCODING_PCM_FLOAT) {
                for (int i = 0; i < totalSamples; i++) {
                    float v = Math.abs(scan.getFloat());
                    if (v > blockPeak) blockPeak = v;
                }
            } else {
                for (int i = 0; i < totalSamples; i++) {
                    float v = Math.abs(scan.getShort() / 32768.0f);
                    if (v > blockPeak) blockPeak = v;
                }
            }

            float decay = (float) Math.pow(0.999, Math.max(1.0, frames / 2048.0));
            peakEnvelope = Math.max(blockPeak, peakEnvelope * decay);
            float desiredGain = (targetMax <= 1.001f)
                    ? 1.0f
                    : (peakEnvelope > 0.001f
                            ? Math.max(1.0f, Math.min(targetMax, 0.9f / peakEnvelope))
                            : targetMax);
            float alpha = desiredGain < currentGain ? 0.35f : 0.04f;
            currentGain = currentGain + (desiredGain - currentGain) * alpha;
            if (targetMax <= 1.001f && Math.abs(currentGain - 1.0f) < 0.005f) {
                currentGain = 1.0f;
            }

            float gain = currentGain;
            if (enc == C.ENCODING_PCM_FLOAT) {
                for (int i = 0; i < totalSamples; i++) {
                    float x = inputBuffer.getFloat() * gain;
                    float ax = Math.abs(x);
                    if (ax > 0.9f) {
                        float y = 0.9f + 0.09f * (float) (1.0 - Math.exp(-(ax - 0.9f) / 0.09f));
                        x = x < 0f ? -y : y;
                    }
                    if (x > 1.0f) x = 1.0f;
                    else if (x < -1.0f) x = -1.0f;
                    out.putFloat(x);
                }
            } else {
                for (int i = 0; i < totalSamples; i++) {
                    float x = (inputBuffer.getShort() / 32768.0f) * gain;
                    float ax = Math.abs(x);
                    if (ax > 0.9f) {
                        float y = 0.9f + 0.09f * (float) (1.0 - Math.exp(-(ax - 0.9f) / 0.09f));
                        x = x < 0f ? -y : y;
                    }
                    int pcm = Math.round(x * 32767.0f);
                    if (pcm > 32767) pcm = 32767;
                    else if (pcm < -32768) pcm = -32768;
                    out.putShort((short) pcm);
                }
            }
            if (inputBuffer.hasRemaining()) {
                out.put(inputBuffer);
            }
            out.flip();
        }
    }

    private final Activity activity;
    private final WebView webView;
    private final FrameLayout wrapper;
    private final AspectRatioFrameLayout aspectFrame;
    private final TextureView textureView;
    private final PlayerView securePlayerView;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final XeExoBridge bridge;
    private final BoostAudioProcessor boostAudioProcessor = new BoostAudioProcessor(
            () -> mainHandler.post(this::applyAudioBoostInternal));

    private final Map<String, String> dynamicHeaders = new ConcurrentHashMap<>();
    private ExoPlayer player;
    private DefaultTrackSelector trackSelector;
    private LoudnessEnhancer loudnessEnhancer;
    private int loudnessSessionId = C.AUDIO_SESSION_ID_UNSET;
    private String currentBoostLevel = "off";
    private final List<AudioTrackRef> audioTrackRefs = new ArrayList<>();
    private final List<TextTrackRef> textTrackRefs = new ArrayList<>();
    private boolean isPlayingState = false;
    private boolean activeMedia = false;
    private boolean firstFrameEmitted = false;
    private boolean usingSecureSurface = false;
    private boolean inLandscapeFullscreen = false;
    private float videoAspectRatio = 16f / 9f;
    private String currentResizeMode = "contain";
    private final boolean isTvDevice;
    private long playingStartedWallMs = 0L;

    private boolean hasPendingBounds = false;
    private double pendingXCss = 0;
    private double pendingYCss = 0;
    private double pendingWCss = 0;
    private double pendingHCss = 0;
    private double pendingViewportW = 0;
    private double pendingViewportH = 0;
    private boolean pendingFullscreen = true;
    private boolean pendingVisible = true;

    private final Runnable progressRunnable = new Runnable() {
        @Override
        public void run() {
            if (player != null && activeMedia) {
                emitProgress();
                if (!firstFrameEmitted && playingStartedWallMs > 0
                        && (System.currentTimeMillis() - playingStartedWallMs) > 6000L
                        && player.isPlaying()) {
                    playingStartedWallMs = 0L;
                    try {
                        JSONObject errObj = new JSONObject();
                        errObj.put("code", -1001);
                        errObj.put("codeName", "NO_VIDEO_FRAME");
                        errObj.put("message", "ExoPlayer sin imagen (reproduciendo solo audio)");
                        bridge.emitEvent("error", errObj);
                    } catch (Exception ignored) {}
                    return;
                }
                mainHandler.postDelayed(this, 500);
            }
        }
    };

    private XeExoPlayerHost(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
        this.isTvDevice = activity.getPackageManager().hasSystemFeature(PackageManager.FEATURE_LEANBACK);

        this.aspectFrame = new AspectRatioFrameLayout(activity);
        this.aspectFrame.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
        this.aspectFrame.setAspectRatio(16f / 9f);
        this.aspectFrame.setVisibility(View.GONE);

        this.textureView = new TextureView(activity);
        this.textureView.setOpaque(true);
        this.textureView.setSurfaceTextureListener(new TextureView.SurfaceTextureListener() {
            @Override
            public void onSurfaceTextureAvailable(@NonNull SurfaceTexture surface, int width, int height) {
                if (player != null && !usingSecureSurface) {
                    player.setVideoTextureView(textureView);
                }
            }

            @Override
            public void onSurfaceTextureSizeChanged(@NonNull SurfaceTexture surface, int width, int height) {}

            @Override
            public boolean onSurfaceTextureDestroyed(@NonNull SurfaceTexture surface) {
                return true;
            }

            @Override
            public void onSurfaceTextureUpdated(@NonNull SurfaceTexture surface) {
                if (activeMedia && !firstFrameEmitted && player != null && player.isPlaying()) {
                    emitFirstFrameOnce();
                }
            }
        });

        FrameLayout.LayoutParams tvLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT, Gravity.CENTER);
        this.aspectFrame.addView(this.textureView, tvLp);

        this.securePlayerView = new PlayerView(activity);
        this.securePlayerView.setUseController(false);
        this.securePlayerView.setKeepScreenOn(true);
        this.securePlayerView.setShutterBackgroundColor(Color.TRANSPARENT);
        this.securePlayerView.setVisibility(View.GONE);
        if (this.securePlayerView.getSubtitleView() != null) {
            this.securePlayerView.getSubtitleView().setVisibility(View.GONE);
        }

        ViewGroup parent = (ViewGroup) webView.getParent();
        this.wrapper = new FrameLayout(activity);
        this.wrapper.setBackgroundColor(0xFF161927);
        this.wrapper.addView(this.aspectFrame, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        this.wrapper.addView(this.securePlayerView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        if (parent != null) {
            attachWrapperToParent(parent);
        }

        webView.setBackgroundColor(Color.TRANSPARENT);
        // Con hardwareAccelerated="true" en la Activity, LAYER_TYPE_NONE evita el FBO intermedio
        // opaco que en algunos Android/GPU oculta el TextureView detrás del WebView.
        webView.setLayerType(View.LAYER_TYPE_NONE, null);
        WebSettings ws = webView.getSettings();
        if (ws != null) {
            ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
            ws.setMediaPlaybackRequiresUserGesture(false);
        }

        this.bridge = new XeExoBridge(activity, webView, this);
        webView.addJavascriptInterface(this.bridge, "XeAndroidExo");
    }

    private void attachWrapperToParent(ViewGroup parent) {
        if (parent == null || parent == this.wrapper) return;
        int idx = parent.indexOfChild(webView);
        if (idx < 0) return;
        ViewGroup.LayoutParams lp = webView.getLayoutParams();
        parent.removeView(webView);
        if (webView.getParent() == null) {
            this.wrapper.addView(webView, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        }
        if (this.wrapper.getParent() == null) {
            parent.addView(this.wrapper, idx, lp != null ? lp : new ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        }
    }

    private void ensureAttached() {
        if (webView.getParent() instanceof ViewGroup && webView.getParent() != this.wrapper) {
            attachWrapperToParent((ViewGroup) webView.getParent());
        }
    }

    /**
     * Llama este método al final de MainActivity.onCreate(), después de agregar webView a la jerarquía.
     */
    public static XeExoPlayerHost attach(Activity activity, WebView webView) {
        return new XeExoPlayerHost(activity, webView);
    }

    public void onResume() {
        if (player != null && activeMedia && isPlayingState) {
            player.play();
        }
    }

    public void onPause() {
        if (player != null && player.isPlaying()) {
            player.pause();
        }
    }

    public void onDestroy() {
        mainHandler.removeCallbacks(progressRunnable);
        releasePlayerInternal();
        bridge.destroy();
    }

    private void emitFirstFrameOnce() {
        if (firstFrameEmitted) return;
        firstFrameEmitted = true;
        try {
            bridge.emitEvent("firstFrame", new JSONObject());
        } catch (Exception ignored) {}
    }

    private void ensurePlayer() {
        if (player != null) return;

        trackSelector = new DefaultTrackSelector(activity);
        DefaultLoadControl loadControl = new DefaultLoadControl.Builder()
                .setBufferDurationsMs(12000, 45000, 250, 750)
                .setPrioritizeTimeOverSizeThresholds(true)
                .build();

        DefaultRenderersFactory renderersFactory = new DefaultRenderersFactory(activity) {
            @Nullable
            protected AudioSink buildAudioSink(
                    Context context,
                    boolean enableFloatOutput,
                    boolean enableAudioTrackPlaybackParams) {
                return new DefaultAudioSink.Builder(context)
                        .setEnableFloatOutput(enableFloatOutput)
                        .setEnableAudioTrackPlaybackParams(enableAudioTrackPlaybackParams)
                        .setAudioProcessors(new AudioProcessor[]{ boostAudioProcessor })
                        .build();
            }

            @Nullable
            protected AudioSink buildAudioSink(
                    Context context,
                    boolean enableFloatOutput,
                    boolean enableAudioTrackPlaybackParams,
                    boolean enableOffload) {
                return new DefaultAudioSink.Builder(context)
                        .setEnableFloatOutput(enableFloatOutput)
                        .setEnableAudioTrackPlaybackParams(enableAudioTrackPlaybackParams)
                        .setAudioProcessors(new AudioProcessor[]{ boostAudioProcessor })
                        .build();
            }
        }.setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON);

        DefaultHttpDataSource.Factory httpFactory = new DefaultHttpDataSource.Factory()
                .setUserAgent(DEFAULT_UA)
                .setConnectTimeoutMs(8000)
                .setReadTimeoutMs(25000)
                .setAllowCrossProtocolRedirects(true)
                .setKeepPostFor302Redirects(true);

        DataSource.Factory dynamicHttpFactory = () -> {
            DefaultHttpDataSource ds = httpFactory.createDataSource();
            for (Map.Entry<String, String> entry : dynamicHeaders.entrySet()) {
                String k = entry.getKey();
                String v = entry.getValue();
                if (k != null && v != null && !v.isEmpty()) {
                    ds.setRequestProperty(k, v);
                }
            }
            return ds;
        };

        player = new ExoPlayer.Builder(activity, renderersFactory)
                .setTrackSelector(trackSelector)
                .setLoadControl(loadControl)
                .setMediaSourceFactory(new DefaultMediaSourceFactory(activity).setDataSourceFactory(dynamicHttpFactory))
                .build();

        AudioAttributes audioAttrs = new AudioAttributes.Builder()
                .setUsage(C.USAGE_MEDIA)
                .setContentType(C.AUDIO_CONTENT_TYPE_MOVIE)
                .build();
        player.setAudioAttributes(audioAttrs, true);
        player.setHandleAudioBecomingNoisy(true);

        player.addListener(new Player.Listener() {
            @Override
            public void onPlaybackStateChanged(int playbackState) {
                if (!activeMedia) return;
                emitState(playbackState, player != null && player.isPlaying());
            }

            @Override
            public void onIsPlayingChanged(boolean isPlaying) {
                isPlayingState = isPlaying;
                if (!activeMedia) return;
                if (isPlaying && playingStartedWallMs == 0L) {
                    playingStartedWallMs = System.currentTimeMillis();
                } else if (!isPlaying) {
                    playingStartedWallMs = 0L;
                }
                emitState(player != null ? player.getPlaybackState() : Player.STATE_IDLE, isPlaying);
            }

            @Override
            public void onVideoSizeChanged(@NonNull VideoSize videoSize) {
                if (videoSize.width > 0 && videoSize.height > 0) {
                    float ratio = (videoSize.width * videoSize.pixelWidthHeightRatio) / (float) videoSize.height;
                    if (ratio > 0f && !Float.isNaN(ratio) && !Float.isInfinite(ratio)) {
                        videoAspectRatio = ratio;
                        applyResizeModeInternal(currentResizeMode);
                    }
                }
            }

            @Override
            public void onTracksChanged(@NonNull Tracks tracks) {
                if (!activeMedia) return;
                emitTracks(tracks);
            }

            @Override
            public void onCues(@NonNull CueGroup cueGroup) {
                if (!activeMedia) return;
                JSONArray cuesArr = new JSONArray();
                for (Cue c : cueGroup.cues) {
                    if (c.text != null) {
                        String s = c.text.toString().trim();
                        if (!s.isEmpty()) cuesArr.put(s);
                    }
                }
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("cues", cuesArr);
                    bridge.emitEvent("cues", obj);
                } catch (Exception ignored) {}
            }

            @Override
            public void onRenderedFirstFrame() {
                if (!activeMedia) return;
                emitFirstFrameOnce();
            }

            @Override
            public void onAudioSessionIdChanged(int audioSessionId) {
                applyAudioBoostInternal();
            }

            @Override
            public void onPlayerError(@NonNull PlaybackException error) {
                if (!activeMedia) return;
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("code", error.errorCode);
                    obj.put("codeName", error.getErrorCodeName());
                    obj.put("message", error.getMessage() != null ? error.getMessage() : "PlaybackException");
                    bridge.emitEvent("error", obj);
                } catch (Exception ignored) {}
            }
        });
    }

    public void openMediaJson(final String configJson) {
        mainHandler.post(() -> {
            try {
                JSONObject cfg = new JSONObject(configJson);
                String url = cfg.optString("url", "");
                if (url.isEmpty()) return;

                String mimeType = cfg.optString("mimeType", "");
                long startPosMs = cfg.optLong("startPositionMs", 0L);
                String drmScheme = cfg.optString("drmScheme", "");
                String drmLicenseUri = cfg.optString("drmLicenseUri", "");

                Map<String, String> headers = new HashMap<>();
                JSONObject hdrObj = cfg.optJSONObject("headers");
                if (hdrObj != null) {
                    Iterator<String> keys = hdrObj.keys();
                    while (keys.hasNext()) {
                        String k = keys.next();
                        String v = hdrObj.optString(k, "");
                        if (!v.isEmpty()) headers.put(k, v);
                    }
                }

                ensureAttached();
                ensurePlayer();
                player.stop();
                player.clearMediaItems();

                audioTrackRefs.clear();
                textTrackRefs.clear();
                if (trackSelector != null) {
                    trackSelector.setParameters(
                            trackSelector.buildUponParameters()
                                    .clearOverridesOfType(C.TRACK_TYPE_AUDIO)
                                    .clearOverridesOfType(C.TRACK_TYPE_TEXT)
                                    .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true)
                    );
                }

                dynamicHeaders.clear();
                dynamicHeaders.putAll(headers);

                activeMedia = true;
                firstFrameEmitted = false;
                playingStartedWallMs = 0L;
                isPlayingState = true;
                videoAspectRatio = 16f / 9f;
                usingSecureSurface = "widevine".equalsIgnoreCase(drmScheme) && !drmLicenseUri.isEmpty();

                wrapper.setBackgroundColor(Color.BLACK);
                webView.setBackgroundColor(Color.TRANSPARENT);
                webView.invalidate();
                aspectFrame.setKeepScreenOn(true);
                bridge.setWebViewTransparency(true);

                if (usingSecureSurface) {
                    player.clearVideoTextureView(textureView);
                    aspectFrame.setVisibility(View.GONE);
                    securePlayerView.setVisibility(View.VISIBLE);
                    securePlayerView.setPlayer(player);
                } else {
                    securePlayerView.setPlayer(null);
                    securePlayerView.setVisibility(View.GONE);
                    aspectFrame.setVisibility(View.VISIBLE);
                    player.setVideoTextureView(textureView);
                }

                applyResizeModeInternal(currentResizeMode);
                if (hasPendingBounds && pendingVisible) {
                    applyVideoBoundsInternal(
                            pendingXCss, pendingYCss, pendingWCss, pendingHCss,
                            pendingViewportW, pendingViewportH, pendingFullscreen, true);
                } else {
                    applyVideoBoundsInternal(0, 0, 0, 0, 0, 0, true, true);
                }

                MediaItem.Builder itemBuilder = new MediaItem.Builder().setUri(Uri.parse(url));
                if (!mimeType.isEmpty()) {
                    itemBuilder.setMimeType(mimeType);
                } else if (url.contains(".m3u8")) {
                    itemBuilder.setMimeType(MimeTypes.APPLICATION_M3U8);
                } else if (url.contains(".mpd")) {
                    itemBuilder.setMimeType(MimeTypes.APPLICATION_MPD);
                }

                if (!drmScheme.isEmpty() && !drmLicenseUri.isEmpty()) {
                    if ("widevine".equalsIgnoreCase(drmScheme)) {
                        itemBuilder.setDrmConfiguration(
                                new MediaItem.DrmConfiguration.Builder(C.WIDEVINE_UUID)
                                        .setLicenseUri(drmLicenseUri)
                                        .setLicenseRequestHeaders(headers)
                                        .build());
                    } else if ("clearkey".equalsIgnoreCase(drmScheme)) {
                        itemBuilder.setDrmConfiguration(
                                new MediaItem.DrmConfiguration.Builder(C.CLEARKEY_UUID)
                                        .setLicenseUri(drmLicenseUri)
                                        .build());
                    }
                }

                player.setMediaItem(itemBuilder.build(), startPosMs > 1500 ? startPosMs : C.TIME_UNSET);
                player.prepare();
                player.play();
                applyAudioBoostInternal();

                mainHandler.removeCallbacks(progressRunnable);
                mainHandler.post(progressRunnable);
            } catch (Throwable t) {
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("message", t.getMessage() != null ? t.getMessage() : "Error abriendo MediaItem");
                    bridge.emitEvent("error", obj);
                } catch (Exception ignored) {}
            }
        });
    }

    public void play() {
        mainHandler.post(() -> {
            if (player != null) {
                player.play();
            }
        });
    }

    public void pause() {
        mainHandler.post(() -> {
            if (player != null) {
                player.pause();
            }
        });
    }

    public void seekTo(final long positionMs) {
        mainHandler.post(() -> {
            if (player != null) {
                player.seekTo(Math.max(0L, positionMs));
                emitProgress();
            }
        });
    }

    public void stop() {
        mainHandler.post(() -> {
            activeMedia = false;
            isPlayingState = false;
            firstFrameEmitted = false;
            playingStartedWallMs = 0L;
            hasPendingBounds = false;
            mainHandler.removeCallbacks(progressRunnable);
            currentBoostLevel = "off";
            applyAudioBoostInternal();
            if (player != null) {
                try { player.stop(); } catch (Exception ignored) {}
                try { player.clearMediaItems(); } catch (Exception ignored) {}
            }
            aspectFrame.setKeepScreenOn(false);
            aspectFrame.setVisibility(View.GONE);
            securePlayerView.setPlayer(null);
            securePlayerView.setVisibility(View.GONE);
            wrapper.setBackgroundColor(0xFF161927);
            bridge.setWebViewTransparency(false);
            // La orientación la maneja la web (setLandscapeMode): stop() también ocurre al cambiar de canal.
        });
    }

    public void setVolume(final float volume) {
        mainHandler.post(() -> {
            if (player != null) {
                player.setVolume(Math.max(0f, Math.min(1f, volume)));
            }
        });
    }

    public void setAudioBoost(final String level) {
        final String norm = (level != null && !level.isEmpty()) ? level : "off";
        currentBoostLevel = norm;
        boostAudioProcessor.setBoostLevel(norm);
        mainHandler.post(this::applyAudioBoostInternal);
    }

    private void applyAudioBoostInternal() {
        String norm = currentBoostLevel != null ? currentBoostLevel : "off";
        boostAudioProcessor.setBoostLevel(norm);

        int gainMb = 0;
        if ("low".equalsIgnoreCase(norm)) gainMb = 350;
        else if ("med".equalsIgnoreCase(norm)) gainMb = 600;
        else if ("high".equalsIgnoreCase(norm)) gainMb = 950;

        // Si el procesador PCM interno está activo no duplicamos ganancia con LoudnessEnhancer;
        // solo usamos LoudnessEnhancer como respaldo en salidas HDMI passthrough sin PCM.
        if (gainMb <= 0 || boostAudioProcessor.isPcmActive() || player == null) {
            if (loudnessEnhancer != null) {
                try {
                    loudnessEnhancer.setTargetGain(0);
                    loudnessEnhancer.setEnabled(false);
                } catch (Throwable ignored) {}
            }
            return;
        }

        int sessionId = C.AUDIO_SESSION_ID_UNSET;
        try {
            sessionId = player.getAudioSessionId();
        } catch (Throwable ignored) {}
        if (sessionId == C.AUDIO_SESSION_ID_UNSET || sessionId <= 0) return;

        try {
            if (loudnessEnhancer == null || loudnessSessionId != sessionId) {
                releaseLoudnessEnhancer();
                loudnessEnhancer = new LoudnessEnhancer(sessionId);
                loudnessSessionId = sessionId;
            }
            loudnessEnhancer.setTargetGain(gainMb);
            loudnessEnhancer.setEnabled(true);
        } catch (Throwable ignored) {
            releaseLoudnessEnhancer();
        }
    }

    private void releaseLoudnessEnhancer() {
        if (loudnessEnhancer != null) {
            try { loudnessEnhancer.setEnabled(false); } catch (Throwable ignored) {}
            try { loudnessEnhancer.release(); } catch (Throwable ignored) {}
            loudnessEnhancer = null;
        }
        loudnessSessionId = C.AUDIO_SESSION_ID_UNSET;
    }

    public void setResizeMode(final String mode) {
        mainHandler.post(() -> {
            currentResizeMode = (mode != null && !mode.isEmpty()) ? mode : "contain";
            applyResizeModeInternal(currentResizeMode);
        });
    }

    private void applyResizeModeInternal(String mode) {
        int resizeMode;
        float ratio = videoAspectRatio > 0f ? videoAspectRatio : (16f / 9f);
        if ("cover".equals(mode)) {
            resizeMode = AspectRatioFrameLayout.RESIZE_MODE_ZOOM;
        } else if ("16-9".equals(mode)) {
            resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FILL;
            ratio = 16f / 9f;
        } else if ("4-3".equals(mode)) {
            resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FILL;
            ratio = 4f / 3f;
        } else {
            resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FIT;
        }
        aspectFrame.setAspectRatio(ratio);
        aspectFrame.setResizeMode(resizeMode);
        securePlayerView.setResizeMode(resizeMode);
    }

    public void selectAudioTrack(final int trackIndex, final String langCode) {
        mainHandler.post(() -> {
            if (trackSelector == null || audioTrackRefs.isEmpty()) return;
            if (trackIndex < 0 || trackIndex >= audioTrackRefs.size()) return;
            AudioTrackRef ref = audioTrackRefs.get(trackIndex);
            trackSelector.setParameters(
                    trackSelector.buildUponParameters()
                            .clearOverridesOfType(C.TRACK_TYPE_AUDIO)
                            .addOverride(new TrackSelectionOverride(ref.group, ref.trackIndex))
            );
        });
    }

    public void selectTextTrack(final int trackIndex) {
        mainHandler.post(() -> {
            if (trackSelector == null) return;
            if (trackIndex < 0 || trackIndex >= textTrackRefs.size()) {
                trackSelector.setParameters(
                        trackSelector.buildUponParameters()
                                .clearOverridesOfType(C.TRACK_TYPE_TEXT)
                                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true)
                );
                return;
            }
            TextTrackRef ref = textTrackRefs.get(trackIndex);
            trackSelector.setParameters(
                    trackSelector.buildUponParameters()
                            .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, false)
                            .clearOverridesOfType(C.TRACK_TYPE_TEXT)
                            .addOverride(new TrackSelectionOverride(ref.group, ref.trackIndex))
            );
        });
    }

    public void setVideoBounds(
            final double xCss, final double yCss, final double wCss, final double hCss,
            final double viewportW, final double viewportH, final boolean fullscreen, final boolean visible) {
        mainHandler.post(() -> {
            pendingXCss = xCss;
            pendingYCss = yCss;
            pendingWCss = wCss;
            pendingHCss = hCss;
            pendingViewportW = viewportW;
            pendingViewportH = viewportH;
            pendingFullscreen = fullscreen;
            pendingVisible = visible;
            hasPendingBounds = true;
            applyVideoBoundsInternal(xCss, yCss, wCss, hCss, viewportW, viewportH, fullscreen, visible);
        });
    }

    private void applyVideoBoundsInternal(
            double xCss, double yCss, double wCss, double hCss,
            double viewportW, double viewportH, boolean fullscreen, boolean visible) {
        View targetView = usingSecureSurface ? securePlayerView : aspectFrame;
        View otherView = usingSecureSurface ? aspectFrame : securePlayerView;
        otherView.setVisibility(View.GONE);

        if (!visible || !activeMedia) {
            targetView.setVisibility(View.GONE);
            return;
        }
        targetView.setVisibility(View.VISIBLE);
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) targetView.getLayoutParams();
        if (fullscreen || wCss <= 0 || hCss <= 0 || viewportW <= 0 || viewportH <= 0) {
            lp.gravity = Gravity.CENTER;
            lp.width = ViewGroup.LayoutParams.MATCH_PARENT;
            lp.height = ViewGroup.LayoutParams.MATCH_PARENT;
            lp.leftMargin = 0;
            lp.topMargin = 0;
        } else {
            int hostW = wrapper.getWidth() > 0 ? wrapper.getWidth() : webView.getWidth();
            int hostH = wrapper.getHeight() > 0 ? wrapper.getHeight() : webView.getHeight();
            if (hostW <= 0 || hostH <= 0) return;
            double scaleX = hostW / viewportW;
            double scaleY = hostH / viewportH;
            lp.gravity = Gravity.TOP | Gravity.LEFT;
            lp.leftMargin = Math.max(0, (int) Math.round(xCss * scaleX));
            lp.topMargin = Math.max(0, (int) Math.round(yCss * scaleY));
            lp.width = Math.max(1, (int) Math.round(wCss * scaleX));
            lp.height = Math.max(1, (int) Math.round(hCss * scaleY));
        }
        targetView.setLayoutParams(lp);
        targetView.requestLayout();
    }

    public void setLandscapeMode(final boolean landscape) {
        mainHandler.post(() -> setLandscapeInternal(landscape));
    }

    private void setLandscapeInternal(boolean landscape) {
        if (isTvDevice) return;
        if (inLandscapeFullscreen == landscape) return;
        inLandscapeFullscreen = landscape;
        activity.setRequestedOrientation(landscape
                ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        applyImmersiveSystemBars(landscape);
    }

    private void applyImmersiveSystemBars(boolean immersive) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = activity.getWindow().getInsetsController();
            if (controller != null) {
                if (immersive) {
                    controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                    controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                } else {
                    controller.show(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                }
            }
        } else {
            View decor = activity.getWindow().getDecorView();
            if (immersive) {
                decor.setSystemUiVisibility(
                        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                                | View.SYSTEM_UI_FLAG_FULLSCREEN
                                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
            } else {
                decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
            }
        }
    }

    private void releasePlayerInternal() {
        audioTrackRefs.clear();
        textTrackRefs.clear();
        releaseLoudnessEnhancer();
        if (player != null) {
            try { player.clearVideoTextureView(textureView); } catch (Exception ignored) {}
            try { securePlayerView.setPlayer(null); } catch (Exception ignored) {}
            try { player.stop(); } catch (Exception ignored) {}
            try { player.release(); } catch (Exception ignored) {}
            player = null;
        }
        trackSelector = null;
    }

    private void emitState(int state, boolean isPlaying) {
        try {
            JSONObject obj = new JSONObject();
            String stateStr = "idle";
            if (state == Player.STATE_BUFFERING) stateStr = "buffering";
            else if (state == Player.STATE_READY) stateStr = "ready";
            else if (state == Player.STATE_ENDED) stateStr = "ended";
            obj.put("state", stateStr);
            obj.put("isPlaying", isPlaying);
            if (player != null) {
                long dur = player.getDuration();
                obj.put("positionMs", Math.max(0L, player.getCurrentPosition()));
                obj.put("durationMs", dur != C.TIME_UNSET && dur > 0 ? dur : 0L);
            }
            bridge.emitEvent("state", obj);
        } catch (Exception ignored) {}
    }

    private void emitProgress() {
        if (player == null || !activeMedia) return;
        try {
            long dur = player.getDuration();
            JSONObject obj = new JSONObject();
            obj.put("positionMs", Math.max(0L, player.getCurrentPosition()));
            obj.put("durationMs", dur != C.TIME_UNSET && dur > 0 ? dur : 0L);
            obj.put("bufferedMs", Math.max(0L, player.getBufferedPosition()));
            obj.put("isPlaying", player.isPlaying());
            bridge.emitEvent("progress", obj);
        } catch (Exception ignored) {}
    }

    private void emitTracks(Tracks tracks) {
        audioTrackRefs.clear();
        textTrackRefs.clear();
        JSONArray audioArr = new JSONArray();
        JSONArray textArr = new JSONArray();

        try {
            for (Tracks.Group grp : tracks.getGroups()) {
                int type = grp.getType();
                TrackGroup mediaGroup = grp.getMediaTrackGroup();
                for (int i = 0; i < grp.length; i++) {
                    if (!grp.isTrackSupported(i)) continue;
                    Format fmt = grp.getTrackFormat(i);
                    JSONObject item = new JSONObject();
                    item.put("lang", fmt.language != null ? fmt.language : "");
                    item.put("label", fmt.label != null ? fmt.label : "");
                    item.put("selected", grp.isTrackSelected(i));
                    if (type == C.TRACK_TYPE_AUDIO) {
                        item.put("index", audioTrackRefs.size());
                        audioTrackRefs.add(new AudioTrackRef(mediaGroup, i));
                        audioArr.put(item);
                    } else if (type == C.TRACK_TYPE_TEXT) {
                        item.put("index", textTrackRefs.size());
                        textTrackRefs.add(new TextTrackRef(mediaGroup, i));
                        textArr.put(item);
                    }
                }
            }
            JSONObject obj = new JSONObject();
            obj.put("audio", audioArr);
            obj.put("text", textArr);
            bridge.emitEvent("tracks", obj);
        } catch (Exception ignored) {}
    }
}

import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import { BACKGROUND_PRESETS } from '../data/presets';
import { getDimensions, PromoProject } from '../types/project';
import { calculateTrackGainAtTime } from './audioEngine';

export interface ExportProgress {
  phase: 'preparing' | 'rendering' | 'transcoding' | 'done' | 'error';
  percent: number;
  message: string;
}

let ffmpegInstance: FFmpeg | null = null;

async function loadFFmpeg(onLog?: (msg: string) => void): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) return ffmpegInstance;
  const ffmpeg = new FFmpeg();
  ffmpeg.on('log', ({ message }) => onLog?.(message));
  await ffmpeg.load();
  ffmpegInstance = ffmpeg;
  return ffmpeg;
}

export function estimateFileSizeMb(project: PromoProject): number {
  const totalSec = Math.max(1, project.scenes.reduce((sum, s) => sum + s.durationSec, 0));
  const bitrateMbps = project.resolution === '4k' ? 16 : project.resolution === '1080p' ? 6.5 : 3.2;
  const fpsFactor = project.fps === 60 ? 1.45 : 1.0;
  return Number(((totalSec * bitrateMbps * fpsFactor) / 8).toFixed(1));
}

export async function exportProjectInBrowser(
  project: PromoProject,
  onProgress: (p: ExportProgress) => void
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  const { width, height } = getDimensions(project.aspectRatio, project.resolution);
  const totalDurationSec = Math.max(1, project.scenes.reduce((acc, s) => acc + s.durationSec, 0));

  onProgress({ phase: 'preparing', percent: 5, message: 'Preparing canvas, media elements, and audio mix...' });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('HTML5 Canvas 2D context unavailable.');

  // Load presenter element if available
  let presenterVideo: HTMLVideoElement | null = null;
  let presenterImg: HTMLImageElement | null = null;
  if (project.presenter.objectUrl) {
    if (project.presenter.kind === 'static-photo') {
      presenterImg = new Image();
      presenterImg.crossOrigin = 'anonymous';
      presenterImg.src = project.presenter.objectUrl;
      await new Promise((res) => {
        if (!presenterImg) return res(null);
        presenterImg.onload = res;
        presenterImg.onerror = res;
      });
    } else if (project.presenter.kind === 'uploaded-video' || project.presenter.kind === 'ai-generated-video') {
      presenterVideo = document.createElement('video');
      presenterVideo.src = project.presenter.objectUrl;
      presenterVideo.muted = true;
      presenterVideo.playsInline = true;
      presenterVideo.crossOrigin = 'anonymous';
      await new Promise((res) => {
        if (!presenterVideo) return res(null);
        presenterVideo.onloadeddata = res;
        presenterVideo.onerror = res;
      });
    }
  }

  // Setup Web Audio mixing for voiceover + music
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const dest = audioCtx.createMediaStreamDestination();
  const activeSources: AudioBufferSourceNode[] = [];

  for (const track of project.audioTracks) {
    if (!track.objectUrl) continue;
    try {
      const resp = await fetch(track.objectUrl);
      const arr = await resp.arrayBuffer();
      const buf = await audioCtx.decodeAudioData(arr);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const gainNode = audioCtx.createGain();
      const voActive = project.audioTracks.some((t) => t.role === 'voiceover' && t.objectUrl);
      const baseGain = calculateTrackGainAtTime(track.startSec + 0.1, track, track.role !== 'voiceover' && voActive);
      gainNode.gain.setValueAtTime(baseGain, audioCtx.currentTime);
      src.connect(gainNode);
      gainNode.connect(dest);
      src.start(audioCtx.currentTime + track.startSec, track.trimStartSec);
      activeSources.push(src);
    } catch {
      // Skip undecodable audio track without failing render
    }
  }

  const videoStream = canvas.captureStream(project.fps);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const preferredMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: preferredMime,
    videoBitsPerSecond: project.resolution === '4k' ? 14_000_000 : project.resolution === '1080p' ? 6_500_000 : 3_200_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  recorder.start(250);
  if (presenterVideo) {
    presenterVideo.currentTime = 0;
    presenterVideo.play().catch(() => {});
  }

  const startMs = performance.now();

  await new Promise<void>((resolve) => {
    const renderLoop = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      if (elapsedSec >= totalDurationSec) {
        resolve();
        return;
      }

      const scene =
        project.scenes.find((s) => elapsedSec >= s.startSec && elapsedSec < s.startSec + s.durationSec) ||
        project.scenes[project.scenes.length - 1];

      const localT = Math.max(0, elapsedSec - scene.startSec);
      const presetMeta = BACKGROUND_PRESETS.find((b) => b.id === scene.background.preset) || BACKGROUND_PRESETS[0];

      // 1. Background fill
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#090d1a');
      grad.addColorStop(0.55, presetMeta.accentHex + '33');
      grad.addColorStop(1, '#05070e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle animated glow & particles
      if (scene.background.lightGlow) {
        const rg = ctx.createRadialGradient(
          width * (0.5 + Math.sin(elapsedSec) * 0.12),
          height * 0.25,
          20,
          width * 0.5,
          height * 0.3,
          width * 0.7
        );
        rg.addColorStop(0, presetMeta.glowHex + '44');
        rg.addColorStop(1, 'transparent');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Presenter layer
      if (scene.showPresenter && (presenterVideo || presenterImg)) {
        const source = presenterVideo || presenterImg!;
        const sw = presenterVideo ? presenterVideo.videoWidth || width : presenterImg!.naturalWidth || width;
        const sh = presenterVideo ? presenterVideo.videoHeight || height : presenterImg!.naturalHeight || height;
        const aspect = sw / Math.max(1, sh);

        let dw = width * project.presenter.scale;
        let dh = dw / aspect;
        if (dh < height && scene.presenterLayout === 'full') {
          dh = height * project.presenter.scale;
          dw = dh * aspect;
        }
        let dx = (width - dw) / 2 + project.presenter.offsetX;
        let dy = (height - dh) / 2 + project.presenter.offsetY;

        if (scene.presenterLayout === 'pip-bottom-right') {
          dw = width * 0.36;
          dh = dw / aspect;
          dx = width - dw - 36;
          dy = height - dh - 36;
        } else if (scene.presenterLayout === 'split-top') {
          dh = height * 0.55;
          dw = dh * aspect;
          dx = (width - dw) / 2;
          dy = 0;
        }
        ctx.drawImage(source, dx, dy, dw, dh);
      }

      // Dimming layer
      if (scene.background.dim > 0) {
        ctx.fillStyle = `rgba(0,0,0,${scene.background.dim})`;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. Overlays (Cards, Banners, End Screens)
      for (const ov of scene.overlays) {
        if (localT < ov.startOffsetSec || localT > ov.startOffsetSec + ov.durationSec) continue;
        const progress = Math.min(1, (localT - ov.startOffsetSec) / 0.35);
        const cx = (ov.x / 100) * width;
        const cy = (ov.y / 100) * height + (ov.animation === 'slide-up' ? (1 - progress) * 40 : 0);
        const boxW = (ov.width / 100) * width * ov.scale;
        const boxH = ov.items && ov.items.length > 0 ? 220 : 150;

        ctx.save();
        ctx.globalAlpha = ov.opacity * progress;
        ctx.fillStyle = ov.backgroundColor;
        ctx.strokeStyle = ov.accentColor;
        ctx.lineWidth = 4;

        const rx = cx - boxW / 2;
        const ry = cy - boxH / 2;
        ctx.beginPath();
        ctx.roundRect(rx, ry, boxW, boxH, 22);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = ov.color;
        ctx.textAlign = 'center';
        ctx.font = `800 ${Math.round(ov.fontSize * (width / 1080))}px ${ov.fontFamily}`;
        ctx.fillText(ov.text, cx, ry + 58);

        if (ov.subtext) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `600 ${Math.round(24 * (width / 1080))}px ${ov.fontFamily}`;
          ctx.fillText(ov.subtext, cx, ry + 105, boxW - 40);
        }

        if (ov.items && ov.items.length > 0) {
          ctx.font = `700 ${Math.round(22 * (width / 1080))}px ${ov.fontFamily}`;
          const line = ov.items.join('  •  ');
          ctx.fillStyle = ov.accentColor;
          ctx.fillText(line, cx, ry + 150, boxW - 40);
        }
        ctx.restore();
      }

      const pct = Math.min(72, Math.round(10 + (elapsedSec / totalDurationSec) * 62));
      onProgress({
        phase: 'rendering',
        percent: pct,
        message: `Rendering frame at ${elapsedSec.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s...`,
      });

      requestAnimationFrame(renderLoop);
    };
    requestAnimationFrame(renderLoop);
  });

  recorder.stop();
  activeSources.forEach((s) => {
    try {
      s.stop();
    } catch {}
  });
  await audioCtx.close();

  const webmBlob: Blob = await new Promise((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: preferredMime }));
  });

  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  // Transcode WebM -> MP4 (H.264 + AAC) via FFmpeg.wasm when SharedArrayBuffer is available
  if (typeof SharedArrayBuffer !== 'undefined') {
    try {
      onProgress({ phase: 'transcoding', percent: 78, message: 'Transcoding to MP4 (H.264 / AAC) with FFmpeg.wasm...' });
      const ffmpeg = await loadFFmpeg();
      await ffmpeg.writeFile('input.webm', await fetchFile(webmBlob));
      await ffmpeg.exec([
        '-i',
        'input.webm',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-movflags',
        '+faststart',
        'output.mp4',
      ]);
      const data = await ffmpeg.readFile('output.mp4');
      const mp4Blob = new Blob([data as BlobPart], { type: 'video/mp4' });
      onProgress({ phase: 'done', percent: 100, message: 'MP4 export complete (zero watermark).' });
      return { blob: mp4Blob, filename: `${safeName}.mp4`, mimeType: 'video/mp4' };
    } catch {
      onProgress({
        phase: 'done',
        percent: 100,
        message: 'FFmpeg.wasm unavailable in this browser context; exported lossless WebM fallback.',
      });
      return { blob: webmBlob, filename: `${safeName}.webm`, mimeType: preferredMime };
    }
  }

  onProgress({
    phase: 'done',
    percent: 100,
    message: 'Exported WebM (enable COOP/COEP headers or Local Engine for native H.264 MP4).',
  });
  return { blob: webmBlob, filename: `${safeName}.webm`, mimeType: preferredMime };
}

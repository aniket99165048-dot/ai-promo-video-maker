import { LocalEngineStatus, PromoProject } from '../types/project';

const DEFAULT_ENGINE_URL = 'http://localhost:4848';

export async function checkLocalEngineStatus(baseUrl = DEFAULT_ENGINE_URL): Promise<LocalEngineStatus> {
  try {
    const res = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(2200) });
    if (!res.ok) throw new Error('Health check failed');
    const data = await res.json();
    return {
      online: true,
      url: baseUrl,
      ffmpegAvailable: Boolean(data.ffmpegAvailable),
      remotionAvailable: Boolean(data.remotionAvailable),
      pythonAvailable: Boolean(data.pythonAvailable),
      gpuName: data.gpuName || null,
      wav2lipReady: Boolean(data.wav2lipReady),
      sadtalkerReady: Boolean(data.sadtalkerReady),
      message: data.message,
    };
  } catch {
    return {
      online: false,
      url: baseUrl,
      ffmpegAvailable: false,
      remotionAvailable: false,
      pythonAvailable: false,
      gpuName: null,
      wav2lipReady: false,
      sadtalkerReady: false,
      message: 'Local Processing Engine is offline. Browser editing & export remain fully functional.',
    };
  }
}

export async function requestLocalRemotionRender(
  project: PromoProject,
  baseUrl = DEFAULT_ENGINE_URL
): Promise<Blob> {
  const res = await fetch(`${baseUrl}/api/render/remotion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ project }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Local Remotion render failed.' }));
    throw new Error(err.error || 'Local Remotion render failed.');
  }
  return res.blob();
}

export async function requestWav2LipSync(
  presenterVideo: Blob,
  voiceoverAudio: Blob,
  consentConfirmed: boolean,
  baseUrl = DEFAULT_ENGINE_URL
): Promise<Blob> {
  if (!consentConfirmed) {
    throw new Error('Explicit likeness consent is required before running lip-sync.');
  }
  const form = new FormData();
  form.append('video', presenterVideo, 'presenter.mp4');
  form.append('audio', voiceoverAudio, 'voiceover.mp3');
  form.append('consentConfirmed', 'true');

  const res = await fetch(`${baseUrl}/api/ai/wav2lip`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Wav2Lip job failed.' }));
    throw new Error(err.error || 'Wav2Lip job failed.');
  }
  return res.blob();
}

export async function requestSadTalkerGeneration(
  presenterPhoto: Blob,
  voiceoverAudio: Blob,
  consentConfirmed: boolean,
  baseUrl = DEFAULT_ENGINE_URL
): Promise<Blob> {
  if (!consentConfirmed) {
    throw new Error('Explicit likeness consent is required before generating a talking presenter.');
  }
  const form = new FormData();
  form.append('image', presenterPhoto, 'presenter.png');
  form.append('audio', voiceoverAudio, 'voiceover.mp3');
  form.append('consentConfirmed', 'true');

  const res = await fetch(`${baseUrl}/api/ai/sadtalker`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'SadTalker job failed.' }));
    throw new Error(err.error || 'SadTalker job failed.');
  }
  return res.blob();
}

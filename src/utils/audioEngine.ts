export interface DecodedAudioMeta {
  durationSec: number;
  waveform: number[];
  sampleRate: number;
  channels: number;
}

const SUPPORTED_AUDIO = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/aac', 'audio/mp4', 'audio/ogg', 'audio/webm'];

export function validateAudioFile(file: File): string | null {
  const extOk = /\.(mp3|wav|aac|m4a|ogg|webm|mp4)$/i.test(file.name);
  if (!SUPPORTED_AUDIO.includes(file.type) && !extOk) {
    return 'Unsupported audio format. Please upload MP3, WAV, AAC, M4A, or MP4.';
  }
  if (file.size > 250 * 1024 * 1024) {
    return 'Audio file exceeds 250 MB browser safety limit.';
  }
  return null;
}

export function validateVideoFile(file: File): string | null {
  const extOk = /\.(mp4|webm|mov|mkv)$/i.test(file.name);
  if (!file.type.startsWith('video/') && !extOk) {
    return 'Unsupported video format. Please upload MP4, WebM, or MOV.';
  }
  if (file.size > 1024 * 1024 * 1024) {
    return 'Video file exceeds 1 GB browser safety limit. Consider using the Local Processing Engine.';
  }
  return null;
}

export async function analyzeAudioFile(file: File, barCount = 96): Promise<DecodedAudioMeta> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const raw = audioBuffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(raw.length / barCount));
    const waveform: number[] = [];
    for (let i = 0; i < barCount; i++) {
      let sum = 0;
      const start = i * blockSize;
      for (let j = 0; j < blockSize; j++) {
        sum += Math.abs(raw[start + j] || 0);
      }
      waveform.push(Math.min(1, Number(((sum / blockSize) * 3.2).toFixed(3))));
    }
    return {
      durationSec: Number(audioBuffer.duration.toFixed(2)),
      waveform,
      sampleRate: audioBuffer.sampleRate,
      channels: audioBuffer.numberOfChannels,
    };
  } finally {
    await ctx.close();
  }
}

export function calculateTrackGainAtTime(
  timeSec: number,
  track: {
    startSec: number;
    durationSec: number;
    volume: number;
    fadeInSec: number;
    fadeOutSec: number;
    duckUnderVoiceover: boolean;
  },
  voiceoverActive: boolean
): number {
  const rel = timeSec - track.startSec;
  if (rel < 0 || rel > track.durationSec) return 0;

  let gain = track.volume;
  if (track.fadeInSec > 0 && rel < track.fadeInSec) {
    gain *= rel / track.fadeInSec;
  }
  if (track.fadeOutSec > 0 && track.durationSec - rel < track.fadeOutSec) {
    gain *= Math.max(0, (track.durationSec - rel) / track.fadeOutSec);
  }
  if (track.duckUnderVoiceover && voiceoverActive) {
    gain *= 0.28;
  }
  return Math.max(0, Math.min(2, gain));
}

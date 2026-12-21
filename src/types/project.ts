export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5';
export type ExportResolution = '720p' | '1080p' | '4k';
export type ExportFps = 30 | 60;

export type TemplateId =
  | 'presenter-intro'
  | 'product-showcase'
  | 'website-promo'
  | 'tech-ad'
  | 'movie-promo'
  | 'sports-promo'
  | 'social-reel'
  | 'end-card';

export type BackgroundPresetId =
  | 'modern-tech-studio'
  | 'neon-blue-purple'
  | 'futuristic-cinematic'
  | 'luxury-office'
  | 'movie-theatre'
  | 'sci-fi-env'
  | 'product-showcase'
  | 'city-night'
  | 'sports-stadium'
  | 'gaming-arena'
  | 'abstract-gradient'
  | 'pro-dark'
  | 'custom';

export type TransitionType = 'none' | 'fade' | 'slide-left' | 'slide-up' | 'zoom-in' | 'wipe';

export type OverlayType =
  | 'title'
  | 'lower-third'
  | 'url-card'
  | 'promo-banner'
  | 'cta-button'
  | 'countdown'
  | 'feature-card'
  | 'category-card'
  | 'subscribe-badge'
  | 'end-screen'
  | 'logo';

export type AnimationStyle = 'fade' | 'slide-up' | 'pop' | 'typewriter' | 'glow-pulse';

export type PresenterSourceKind = 'none' | 'uploaded-video' | 'ai-generated-video' | 'static-photo';

export interface PresenterAsset {
  id: string;
  name: string;
  kind: PresenterSourceKind;
  assetKey?: string; // IndexedDB key
  objectUrl?: string; // Runtime blob URL
  mimeType?: string;
  consentConfirmed: boolean;
  consentNote: string;
  aiEngineUsed?: 'wav2lip' | 'sadtalker' | 'imported-ai' | 'none';
  chromaKeyEnabled: boolean;
  chromaKeyColor: string;
  chromaKeyTolerance: number;
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface BackgroundSettings {
  preset: BackgroundPresetId;
  customAssetKey?: string;
  customObjectUrl?: string;
  customMediaType?: 'image' | 'video';
  blur: number; // 0-20 px
  dim: number; // 0-0.9
  saturation: number; // 0.5-2
  contrast: number; // 0.5-2
  cameraZoom: number; // 1.0 - 1.35
  cameraPanX: number; // -100 to 100
  cameraPanY: number; // -100 to 100
  parallax: boolean;
  particles: boolean;
  lightGlow: boolean;
}

export interface OverlayElement {
  id: string;
  type: OverlayType;
  text: string;
  subtext?: string;
  items?: string[];
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  width: number; // percentage 10-100
  scale: number;
  opacity: number;
  startOffsetSec: number;
  durationSec: number;
  fontFamily: string;
  fontSize: number;
  color: string;
  accentColor: string;
  backgroundColor: string;
  animation: AnimationStyle;
  logoObjectUrl?: string;
  logoAssetKey?: string;
}

export interface SceneItem {
  id: string;
  title: string;
  description: string;
  scriptSegment: string;
  startSec: number;
  durationSec: number;
  template: TemplateId;
  showPresenter: boolean;
  presenterLayout: 'full' | 'split-top' | 'pip-bottom-right' | 'center-card';
  background: BackgroundSettings;
  mediaAssetKey?: string;
  mediaObjectUrl?: string;
  mediaType?: 'image' | 'video';
  overlays: OverlayElement[];
  transitionIn: TransitionType;
  transitionDurationSec: number;
}

export interface AudioTrack {
  id: string;
  role: 'voiceover' | 'music' | 'sfx';
  name: string;
  assetKey?: string;
  objectUrl?: string;
  durationSec: number;
  startSec: number;
  trimStartSec: number;
  trimEndSec: number;
  volume: number; // 0-2
  fadeInSec: number;
  fadeOutSec: number;
  duckUnderVoiceover: boolean;
  waveform: number[];
  lockedExactAudio?: boolean;
}

export interface MediaAssetRecord {
  key: string;
  name: string;
  type: 'video' | 'image' | 'audio';
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
  objectUrl?: string;
  missing?: boolean;
}

export interface PromoProject {
  id: string;
  name: string;
  updatedAt: number;
  aspectRatio: AspectRatio;
  fps: ExportFps;
  resolution: ExportResolution;
  exactAudioMode: boolean;
  subtitlesEnabled: boolean;
  fullScript: string;
  brandName: string;
  brandUrl: string;
  brandPrimaryColor: string;
  presenter: PresenterAsset;
  scenes: SceneItem[];
  audioTracks: AudioTrack[];
  mediaLibrary: MediaAssetRecord[];
}

export interface LocalEngineStatus {
  online: boolean;
  url: string;
  ffmpegAvailable: boolean;
  remotionAvailable: boolean;
  pythonAvailable: boolean;
  gpuName: string | null;
  wav2lipReady: boolean;
  sadtalkerReady: boolean;
  message?: string;
}

export function getDimensions(ratio: AspectRatio, res: ExportResolution): { width: number; height: number } {
  const base = res === '720p' ? 720 : res === '1080p' ? 1080 : 2160;
  switch (ratio) {
    case '9:16':
      return { width: base, height: Math.round((base * 16) / 9) };
    case '16:9':
      return { width: Math.round((base * 16) / 9), height: base };
    case '1:1':
      return { width: base, height: base };
    case '4:5':
      return { width: base, height: Math.round((base * 5) / 4) };
  }
}

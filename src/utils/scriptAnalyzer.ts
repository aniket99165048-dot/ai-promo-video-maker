import { defaultBackground } from '../data/presets';
import { BackgroundPresetId, OverlayElement, SceneItem, TemplateId, TransitionType } from '../types/project';

interface TimingOverride {
  index: number;
  durationSec: number;
}

function detectSceneTheme(sentence: string, index: number, total: number): {
  template: TemplateId;
  bg: BackgroundPresetId;
  title: string;
  overlayType: OverlayElement['type'];
} {
  const lower = sentence.toLowerCase();
  if (index === 0) {
    return { template: 'presenter-intro', bg: 'neon-blue-purple', title: 'Introduction & Hook', overlayType: 'title' };
  }
  if (index === total - 1 || /subscribe|save|download|visit|now|join/.test(lower)) {
    return { template: 'end-card', bg: 'pro-dark', title: 'Final Promotion & CTA', overlayType: 'end-screen' };
  }
  if (/sport|cricket|football|live|match|stadium/.test(lower)) {
    return { template: 'sports-promo', bg: 'sports-stadium', title: 'Live Sports Highlight', overlayType: 'promo-banner' };
  }
  if (/website|\.com|\.app|\.io|vercel|link|url|browser/.test(lower)) {
    return { template: 'website-promo', bg: 'modern-tech-studio', title: 'Website Showcase', overlayType: 'url-card' };
  }
  if (/categor|movie|anime|series|hindi|hollywood|south|genre/.test(lower)) {
    return { template: 'movie-promo', bg: 'movie-theatre', title: 'Categories Showcase', overlayType: 'category-card' };
  }
  if (/feature|sign-in|watchlist|comment|request|sync|fast|free|hd/.test(lower)) {
    return { template: 'tech-ad', bg: 'futuristic-cinematic', title: 'Key Features', overlayType: 'feature-card' };
  }
  return { template: 'product-showcase', bg: 'product-showcase', title: `Scene ${index + 1}`, overlayType: 'lower-third' };
}

export function generateScenesFromScript(
  script: string,
  options: {
    targetTotalDurationSec?: number;
    brandName: string;
    brandUrl: string;
    brandColor: string;
    manualDurations?: TimingOverride[];
  }
): SceneItem[] {
  const rawSentences: string[] = [];
  script
    .replace(/\r/g, '\n')
    .split('\n')
    .forEach((line) => {
      const matches = line.match(/.*?[.!?।](?=\s|$)|.+$/g);
      if (!matches) return;
      matches.forEach((part) => {
        const trimmed = part.trim();
        if (trimmed) rawSentences.push(trimmed);
      });
    });

  if (rawSentences.length === 0) return [];

  // Group into 3-6 balanced scenes if there are too many tiny sentences
  const segments: string[] = [];
  if (rawSentences.length > 6) {
    const chunkSize = Math.ceil(rawSentences.length / 5);
    for (let i = 0; i < rawSentences.length; i += chunkSize) {
      segments.push(rawSentences.slice(i, i + chunkSize).join(' '));
    }
  } else {
    segments.push(...rawSentences);
  }

  const wordCounts = segments.map((s) => Math.max(1, s.split(/\s+/).length));
  const totalWords = wordCounts.reduce((a, b) => a + b, 0);
  // Natural speaking pace ~2.4 words/sec if no voiceover duration provided
  const targetTotal = options.targetTotalDurationSec && options.targetTotalDurationSec > 2
    ? options.targetTotalDurationSec
    : Math.max(10, Math.round(totalWords / 2.4));

  const transitions: TransitionType[] = ['fade', 'slide-left', 'zoom-in', 'slide-up', 'wipe'];
  let cursor = 0;

  return segments.map((seg, i) => {
    const override = options.manualDurations?.find((m) => m.index === i);
    const proportional = Number(((wordCounts[i] / totalWords) * targetTotal).toFixed(1));
    const durationSec = Math.max(2, override ? override.durationSec : proportional);

    const theme = detectSceneTheme(seg, i, segments.length);
    const startSec = Number(cursor.toFixed(2));
    cursor += durationSec;

    const extractedItems = seg
      .split(/,|aur|and|&/i)
      .map((x) => x.replace(/[.!?]/g, '').trim())
      .filter((x) => x.length > 2 && x.length < 28)
      .slice(0, 5);

    const primaryText =
      theme.overlayType === 'url-card'
        ? options.brandUrl || 'yourwebsite.com'
        : theme.overlayType === 'end-screen'
        ? options.brandName || 'BRAND'
        : theme.title.toUpperCase();

    const subtext =
      theme.overlayType === 'end-screen'
        ? `${options.brandUrl} • SAVE NOW & SUBSCRIBE!`
        : seg.length > 68
        ? `${seg.slice(0, 65)}...`
        : seg;

    const overlay: OverlayElement = {
      id: `ov-auto-${Date.now()}-${i}`,
      type: theme.overlayType,
      text: primaryText,
      subtext,
      items:
        theme.overlayType === 'category-card' || theme.overlayType === 'feature-card'
          ? extractedItems.length >= 2
            ? extractedItems
            : ['HD Quality', 'Fast Access', 'Free Features', 'Instant Sync']
          : undefined,
      x: 50,
      y: theme.overlayType === 'title' ? 18 : theme.overlayType === 'category-card' ? 46 : 76,
      width: 88,
      scale: 1,
      opacity: 1,
      startOffsetSec: 0.2,
      durationSec: Math.max(1.5, Number((durationSec - 0.3).toFixed(1))),
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: theme.overlayType === 'end-screen' || theme.overlayType === 'title' ? 48 : 34,
      color: '#ffffff',
      accentColor: options.brandColor || '#ef4444',
      backgroundColor: 'rgba(10, 14, 24, 0.86)',
      animation: i % 2 === 0 ? 'pop' : 'slide-up',
    };

    return {
      id: `scene-auto-${Date.now()}-${i}`,
      title: `Scene ${i + 1} — ${theme.title}`,
      description: `Auto-generated ${theme.template} scene (${durationSec}s)`,
      scriptSegment: seg,
      startSec,
      durationSec,
      template: theme.template,
      showPresenter: true,
      presenterLayout: i === 2 ? 'pip-bottom-right' : i === 1 ? 'split-top' : 'full',
      background: defaultBackground(theme.bg),
      overlays: [overlay],
      transitionIn: transitions[i % transitions.length],
      transitionDurationSec: 0.4,
    };
  });
}

export function recomputeSceneStarts(scenes: SceneItem[]): SceneItem[] {
  let t = 0;
  return scenes.map((s) => {
    const updated = { ...s, startSec: Number(t.toFixed(2)) };
    t += s.durationSec;
    return updated;
  });
}

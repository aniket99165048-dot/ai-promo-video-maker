import React, { useState } from 'react';
import {
  AlertCircle,
  Film,
  Image as ImageIcon,
  LayoutTemplate,
  Music,
  ShieldCheck,
  Sparkles,
  Type,
  Upload,
  UserCheck,
  Wand2,
} from 'lucide-react';
import { AUDIO_CATEGORIES, BACKGROUND_PRESETS, TEMPLATES } from '../data/presets';
import {
  BackgroundPresetId,
  LocalEngineStatus,
  OverlayType,
  PromoProject,
  SceneItem,
  TemplateId,
} from '../types/project';

type SidebarTab = 'script' | 'presenter' | 'media' | 'backgrounds' | 'audio' | 'text' | 'templates';

interface LeftSidebarProps {
  project: PromoProject;
  selectedScene: SceneItem | null;
  engineStatus: LocalEngineStatus;
  onUpdateScript: (script: string) => void;
  onGenerateFromScript: () => void;
  onToggleExactAudio: (val: boolean) => void;
  onToggleSubtitles: (val: boolean) => void;
  onUploadPresenter: (file: File, kind: 'uploaded-video' | 'static-photo' | 'ai-generated-video') => void;
  onUpdatePresenterConsent: (confirmed: boolean, note: string) => void;
  onRunAiPresenter: (engine: 'wav2lip' | 'sadtalker') => Promise<void>;
  onUploadAudio: (file: File, role: 'voiceover' | 'music' | 'sfx') => void;
  onUploadMedia: (file: File) => void;
  onAttachMediaToScene: (assetKey: string, objectUrl: string, type: 'image' | 'video') => void;
  onSelectBackground: (preset: BackgroundPresetId) => void;
  onUploadCustomBackground: (file: File) => void;
  onAddOverlay: (type: OverlayType) => void;
  onApplyTemplate: (template: TemplateId) => void;
}

const OVERLAY_PRESETS: { type: OverlayType; label: string }[] = [
  { type: 'title', label: 'Animated Title' },
  { type: 'lower-third', label: 'Lower Third' },
  { type: 'url-card', label: 'Website URL Card' },
  { type: 'promo-banner', label: 'Promo Banner' },
  { type: 'feature-card', label: 'Feature Card' },
  { type: 'category-card', label: 'Category Card' },
  { type: 'cta-button', label: 'CTA Button' },
  { type: 'subscribe-badge', label: 'Subscribe Badge' },
  { type: 'countdown', label: 'Countdown Card' },
  { type: 'end-screen', label: 'End Screen' },
  { type: 'logo', label: 'Logo Lockup' },
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  project,
  selectedScene,
  engineStatus,
  onUpdateScript,
  onGenerateFromScript,
  onToggleExactAudio,
  onToggleSubtitles,
  onUploadPresenter,
  onUpdatePresenterConsent,
  onRunAiPresenter,
  onUploadAudio,
  onUploadMedia,
  onAttachMediaToScene,
  onSelectBackground,
  onUploadCustomBackground,
  onAddOverlay,
  onApplyTemplate,
}) => {
  const [tab, setTab] = useState<SidebarTab>('presenter');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const tabs: { id: SidebarTab; label: string; icon: React.ReactNode }[] = [
    { id: 'presenter', label: 'Presenter', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'script', label: 'AI Script', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'audio', label: 'Audio', icon: <Music className="w-4 h-4" /> },
    { id: 'backgrounds', label: 'BG', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'text', label: 'Graphics', icon: <Type className="w-4 h-4" /> },
    { id: 'templates', label: 'Templates', icon: <LayoutTemplate className="w-4 h-4" /> },
    { id: 'media', label: 'Media', icon: <Film className="w-4 h-4" /> },
  ];

  const triggerAi = async (engine: 'wav2lip' | 'sadtalker') => {
    setAiMessage(null);
    setAiBusy(true);
    try {
      await onRunAiPresenter(engine);
      setAiMessage(`Successfully generated AI presenter via ${engine.toUpperCase()}.`);
    } catch (e) {
      setAiMessage(e instanceof Error ? e.message : 'AI presenter generation failed.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <aside className="w-80 bg-studio-panel border-r border-studio-border flex shrink-0 overflow-hidden">
      {/* Vertical Icon Rail */}
      <nav className="w-16 bg-[#0c0f17] border-r border-studio-border flex flex-col items-center py-2 gap-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`w-13 px-1.5 py-2 rounded-lg flex flex-col items-center gap-1 text-[10px] font-medium transition ${
              tab === t.id
                ? 'bg-red-600/20 text-red-400 border border-red-500/30'
                : 'text-slate-400 hover:text-white hover:bg-studio-surface'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Active Tool Drawer */}
      <div className="flex-1 p-3 overflow-y-auto space-y-3 text-xs">
        {tab === 'presenter' && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">AI Presenter System</h3>
            <div className="p-2.5 rounded-lg bg-studio-surface border border-studio-border space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Active Source:</span>
                <span className="font-semibold text-white truncate max-w-[120px]">{project.presenter.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Output Classification:</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    project.presenter.kind === 'ai-generated-video'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : project.presenter.kind === 'static-photo'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {project.presenter.kind === 'ai-generated-video'
                    ? 'AI Lip-Synced Video'
                    : project.presenter.kind === 'static-photo'
                    ? 'Static Photo (Not AI Video)'
                    : project.presenter.kind === 'uploaded-video'
                    ? 'Uploaded Video'
                    : 'None'}
                </span>
              </div>
            </div>

            {/* Mandatory Likeness Consent */}
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-2">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.presenter.consentConfirmed}
                  onChange={(e) => onUpdatePresenterConsent(e.target.checked, project.presenter.consentNote)}
                  className="mt-0.5 accent-red-500"
                />
                <span className="text-[11px] text-amber-100 leading-snug">
                  <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                  I confirm I have explicit permission/consent to use this person's face and likeness.
                </span>
              </label>
              <input
                value={project.presenter.consentNote}
                onChange={(e) => onUpdatePresenterConsent(project.presenter.consentConfirmed, e.target.value)}
                placeholder="Optional authorization note (e.g. Self / Signed Release)"
                className="w-full bg-studio-bg border border-studio-border rounded px-2 py-1 text-[11px]"
              />
            </div>

            {/* Upload / Replace Presenter */}
            <div className="space-y-2">
              <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-studio-surface hover:bg-studio-border/60 border border-studio-border cursor-pointer font-medium">
                <Upload className="w-3.5 h-3.5 text-red-400" />
                Upload / Replace Presenter Video
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && onUploadPresenter(e.target.files[0], 'uploaded-video')}
                />
              </label>

              <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-studio-surface hover:bg-studio-border/60 border border-studio-border cursor-pointer font-medium">
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                Upload / Replace Presenter Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && onUploadPresenter(e.target.files[0], 'static-photo')}
                />
              </label>

              <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-studio-surface hover:bg-studio-border/60 border border-emerald-500/40 cursor-pointer font-medium text-emerald-300">
                <Upload className="w-3.5 h-3.5" />
                Import Pre-Generated AI Presenter Video
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && onUploadPresenter(e.target.files[0], 'ai-generated-video')}
                />
              </label>
            </div>

            {/* Real Local AI Adapters */}
            <div className="p-2.5 rounded-lg bg-studio-surface border border-studio-border space-y-2">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-purple-400" /> Local Open-Source AI Lip-Sync
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Requires Local Processing Engine with open-source checkpoints installed. Static photos are never faked as AI talking video.
              </p>

              <button
                disabled={aiBusy || !engineStatus.wav2lipReady || !project.presenter.consentConfirmed}
                onClick={() => triggerAi('wav2lip')}
                className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-semibold"
              >
                {aiBusy ? 'Processing...' : 'Run Wav2Lip (Video + Exact Audio)'}
              </button>

              <button
                disabled={aiBusy || !engineStatus.sadtalkerReady || !project.presenter.consentConfirmed}
                onClick={() => triggerAi('sadtalker')}
                className="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white font-semibold"
              >
                {aiBusy ? 'Processing...' : 'Run SadTalker (Photo + Exact Audio)'}
              </button>

              {!engineStatus.online && (
                <div className="flex items-start gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 p-2 rounded">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    Local AI engine not detected. Run <code>npm start</code> inside <code>local-engine/</code> or import a pre-generated presenter video above.
                  </span>
                </div>
              )}

              {aiMessage && (
                <div className="text-[11px] text-slate-200 bg-studio-bg p-2 rounded border border-studio-border">
                  {aiMessage}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'script' && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">Script-to-Video Generator</h3>
            <p className="text-[11px] text-slate-400">
              Paste your script below. Scenes, timings, storyboard descriptions, transitions, and cards are generated automatically without altering your voiceover.
            </p>
            <textarea
              rows={8}
              value={project.fullScript}
              onChange={(e) => onUpdateScript(e.target.value)}
              className="w-full bg-studio-bg border border-studio-border rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none focus:border-red-500"
              placeholder="Paste your promotional script here..."
            />
            <label className="flex items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={project.exactAudioMode}
                onChange={(e) => onToggleExactAudio(e.target.checked)}
                className="accent-red-500"
              />
              Exact-Audio Lock (never invent dialogue)
            </label>
            <label className="flex items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={project.subtitlesEnabled}
                onChange={(e) => onToggleSubtitles(e.target.checked)}
                className="accent-red-500"
              />
              Show On-Screen Subtitles
            </label>
            <button
              onClick={onGenerateFromScript}
              className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> Auto-Generate Timeline & Scenes
            </button>
          </div>
        )}

        {tab === 'audio' && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">Audio Studio</h3>
            <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-200 cursor-pointer font-semibold">
              <Upload className="w-4 h-4" /> Upload Voiceover (MP3/WAV/AAC)
              <input
                type="file"
                accept="audio/*,video/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadAudio(e.target.files[0], 'voiceover')}
              />
            </label>

            <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-studio-surface hover:bg-studio-border/60 border border-studio-border cursor-pointer font-medium">
              <Upload className="w-3.5 h-3.5 text-cyan-400" /> Import Background Music
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadAudio(e.target.files[0], 'music')}
              />
            </label>

            <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-studio-surface hover:bg-studio-border/60 border border-studio-border cursor-pointer font-medium">
              <Upload className="w-3.5 h-3.5 text-purple-400" /> Import Sound Effect (SFX)
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadAudio(e.target.files[0], 'sfx')}
              />
            </label>

            <div className="pt-2 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Royalty-Free Music Categories
              </div>
              {AUDIO_CATEGORIES.map((c) => (
                <div key={c.id} className="p-2 rounded-lg bg-studio-surface border border-studio-border">
                  <div className="flex justify-between font-semibold text-white">
                    <span>{c.label}</span>
                    <span className="text-[10px] text-slate-400">{c.bpm} BPM</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">{c.note}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'backgrounds' && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">Cinematic Backgrounds</h3>
            <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-studio-surface hover:bg-studio-border/60 border border-studio-border cursor-pointer font-medium">
              <Upload className="w-3.5 h-3.5 text-red-400" /> Upload Custom Image / Video BG
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadCustomBackground(e.target.files[0])}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              {BACKGROUND_PRESETS.map((bg) => (
                <button
                  key={bg.id}
                  onClick={() => onSelectBackground(bg.id)}
                  className={`rounded-lg overflow-hidden border text-left transition ${
                    selectedScene?.background.preset === bg.id
                      ? 'border-red-500 ring-1 ring-red-500'
                      : 'border-studio-border hover:border-slate-500'
                  }`}
                >
                  <div className="h-12 w-full" style={{ background: bg.gradient }} />
                  <div className="p-1.5 bg-studio-surface">
                    <div className="text-[10px] font-bold text-white truncate">{bg.label}</div>
                    <div className="text-[9px] text-slate-400">{bg.category}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'text' && (
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white">Animated Text & Graphics</h3>
            <p className="text-[11px] text-slate-400">Click to add to the selected scene:</p>
            <div className="grid grid-cols-1 gap-1.5">
              {OVERLAY_PRESETS.map((ov) => (
                <button
                  key={ov.type}
                  onClick={() => onAddOverlay(ov.type)}
                  className="w-full text-left px-3 py-2 rounded-lg bg-studio-surface hover:bg-red-600/20 border border-studio-border hover:border-red-500/40 font-medium text-slate-200"
                >
                  + {ov.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'templates' && (
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white">Remotion Scene Templates</h3>
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() => onApplyTemplate(tpl.id)}
                className={`w-full text-left p-2.5 rounded-lg border transition ${
                  selectedScene?.template === tpl.id
                    ? 'bg-red-600/15 border-red-500'
                    : 'bg-studio-surface border-studio-border hover:border-slate-500'
                }`}
              >
                <div className="font-bold text-white">{tpl.name}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{tpl.description}</div>
              </button>
            ))}
          </div>
        )}

        {tab === 'media' && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">Project Media Library</h3>
            <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-studio-surface hover:bg-studio-border/60 border border-studio-border cursor-pointer font-medium">
              <Upload className="w-3.5 h-3.5 text-red-400" /> Upload Image / Video Asset
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadMedia(e.target.files[0])}
              />
            </label>
            {project.mediaLibrary.length === 0 ? (
              <p className="text-[11px] text-slate-500">No media uploaded yet.</p>
            ) : (
              <div className="space-y-1.5">
                {project.mediaLibrary.map((m) => (
                  <div
                    key={m.key}
                    className="p-2 rounded-lg bg-studio-surface border border-studio-border flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{m.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {m.type.toUpperCase()} • {(m.sizeBytes / 1024 / 1024).toFixed(2)} MB
                        {m.missing && ' • MISSING'}
                      </div>
                    </div>
                    {m.objectUrl && (m.type === 'image' || m.type === 'video') && (
                      <button
                        onClick={() => onAttachMediaToScene(m.key, m.objectUrl!, m.type as 'image' | 'video')}
                        className="px-2 py-1 rounded bg-red-600/20 text-red-300 text-[10px] font-bold shrink-0"
                      >
                        Use
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

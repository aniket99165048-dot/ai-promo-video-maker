import React from 'react';
import { Trash2 } from 'lucide-react';
import {
  AnimationStyle,
  AudioTrack,
  OverlayElement,
  PresenterAsset,
  SceneItem,
  TransitionType,
} from '../types/project';

interface RightInspectorProps {
  scene: SceneItem | null;
  selectedOverlayId: string | null;
  presenter: PresenterAsset;
  audioTracks: AudioTrack[];
  onUpdateScene: (patch: Partial<SceneItem>) => void;
  onUpdateOverlay: (overlayId: string, patch: Partial<OverlayElement>) => void;
  onDeleteOverlay: (overlayId: string) => void;
  onSelectOverlay: (overlayId: string | null) => void;
  onUpdatePresenter: (patch: Partial<PresenterAsset>) => void;
  onUpdateAudioTrack: (trackId: string, patch: Partial<AudioTrack>) => void;
  onDeleteAudioTrack: (trackId: string) => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  scene,
  selectedOverlayId,
  presenter,
  audioTracks,
  onUpdateScene,
  onUpdateOverlay,
  onDeleteOverlay,
  onSelectOverlay,
  onUpdatePresenter,
  onUpdateAudioTrack,
  onDeleteAudioTrack,
}) => {
  if (!scene) {
    return (
      <aside className="w-80 bg-studio-panel border-l border-studio-border p-4 text-xs text-slate-400">
        Select a scene on the timeline to inspect properties.
      </aside>
    );
  }

  const activeOverlay = scene.overlays.find((o) => o.id === selectedOverlayId) || scene.overlays[0] || null;

  return (
    <aside className="w-80 bg-studio-panel border-l border-studio-border p-3 overflow-y-auto space-y-4 text-xs shrink-0">
      {/* Scene Properties */}
      <section className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Scene Properties</h3>
        <input
          value={scene.title}
          onChange={(e) => onUpdateScene({ title: e.target.value })}
          className="w-full bg-studio-surface border border-studio-border rounded px-2.5 py-1.5 text-white font-semibold"
        />
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] text-slate-400">Duration (sec)</label>
            <input
              type="number"
              min={1}
              max={120}
              step={0.5}
              value={scene.durationSec}
              onChange={(e) => onUpdateScene({ durationSec: Math.max(1, Number(e.target.value) || 1) })}
              className="w-full bg-studio-surface border border-studio-border rounded px-2 py-1 mt-0.5"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400">Transition In</label>
            <select
              value={scene.transitionIn}
              onChange={(e) => onUpdateScene({ transitionIn: e.target.value as TransitionType })}
              className="w-full bg-studio-surface border border-studio-border rounded px-2 py-1 mt-0.5"
            >
              <option value="none">None</option>
              <option value="fade">Fade</option>
              <option value="slide-left">Slide Left</option>
              <option value="slide-up">Slide Up</option>
              <option value="zoom-in">Zoom In</option>
              <option value="wipe">Wipe</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-1.5 text-slate-300">
            <input
              type="checkbox"
              checked={scene.showPresenter}
              onChange={(e) => onUpdateScene({ showPresenter: e.target.checked })}
              className="accent-red-500"
            />
            Show Presenter
          </label>
          <select
            value={scene.presenterLayout}
            onChange={(e) =>
              onUpdateScene({ presenterLayout: e.target.value as SceneItem['presenterLayout'] })
            }
            className="bg-studio-surface border border-studio-border rounded px-2 py-1"
          >
            <option value="full">Full Frame</option>
            <option value="split-top">Split Top</option>
            <option value="pip-bottom-right">PiP Corner</option>
          </select>
        </div>
      </section>

      {/* Background Grading & Camera */}
      <section className="space-y-2 border-t border-studio-border pt-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Background & Camera</h3>
        <div className="space-y-1.5">
          <label className="flex justify-between text-[11px]">
            <span>Dimming</span>
            <span>{Math.round(scene.background.dim * 100)}%</span>
          </label>
          <input
            type="range"
            min={0}
            max={0.85}
            step={0.05}
            value={scene.background.dim}
            onChange={(e) =>
              onUpdateScene({ background: { ...scene.background, dim: Number(e.target.value) } })
            }
            className="w-full"
          />

          <label className="flex justify-between text-[11px]">
            <span>Blur</span>
            <span>{scene.background.blur}px</span>
          </label>
          <input
            type="range"
            min={0}
            max={18}
            step={1}
            value={scene.background.blur}
            onChange={(e) =>
              onUpdateScene({ background: { ...scene.background, blur: Number(e.target.value) } })
            }
            className="w-full"
          />

          <label className="flex justify-between text-[11px]">
            <span>Camera Zoom</span>
            <span>{scene.background.cameraZoom.toFixed(2)}x</span>
          </label>
          <input
            type="range"
            min={1}
            max={1.35}
            step={0.02}
            value={scene.background.cameraZoom}
            onChange={(e) =>
              onUpdateScene({ background: { ...scene.background, cameraZoom: Number(e.target.value) } })
            }
            className="w-full"
          />

          <div className="flex gap-3 pt-1">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={scene.background.particles}
                onChange={(e) =>
                  onUpdateScene({ background: { ...scene.background, particles: e.target.checked } })
                }
                className="accent-red-500"
              />
              Particles
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={scene.background.lightGlow}
                onChange={(e) =>
                  onUpdateScene({ background: { ...scene.background, lightGlow: e.target.checked } })
                }
                className="accent-red-500"
              />
              Light Glow
            </label>
          </div>
        </div>
      </section>

      {/* Presenter Scale */}
      <section className="space-y-1.5 border-t border-studio-border pt-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Presenter Framing</h3>
        <label className="flex justify-between text-[11px]">
          <span>Scale</span>
          <span>{presenter.scale.toFixed(2)}x</span>
        </label>
        <input
          type="range"
          min={0.5}
          max={1.8}
          step={0.05}
          value={presenter.scale}
          onChange={(e) => onUpdatePresenter({ scale: Number(e.target.value) })}
          className="w-full"
        />
      </section>

      {/* Active Overlay Inspector */}
      <section className="space-y-2 border-t border-studio-border pt-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Scene Overlays ({scene.overlays.length})
          </h3>
        </div>

        {scene.overlays.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {scene.overlays.map((o, idx) => (
              <button
                key={o.id}
                onClick={() => onSelectOverlay(o.id)}
                className={`px-2 py-1 rounded text-[11px] border ${
                  activeOverlay?.id === o.id
                    ? 'bg-red-600/20 border-red-500 text-white'
                    : 'bg-studio-surface border-studio-border text-slate-400'
                }`}
              >
                #{idx + 1} {o.type}
              </button>
            ))}
          </div>
        )}

        {activeOverlay && (
          <div className="space-y-2 bg-studio-surface/60 p-2.5 rounded-lg border border-studio-border">
            <div className="flex justify-between items-center">
              <span className="font-bold text-white uppercase text-[10px]">{activeOverlay.type}</span>
              <button
                onClick={() => onDeleteOverlay(activeOverlay.id)}
                className="text-slate-400 hover:text-red-400"
                title="Delete Overlay"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              value={activeOverlay.text}
              onChange={(e) => onUpdateOverlay(activeOverlay.id, { text: e.target.value })}
              placeholder="Primary Text"
              className="w-full bg-studio-bg border border-studio-border rounded px-2 py-1"
            />
            <input
              value={activeOverlay.subtext || ''}
              onChange={(e) => onUpdateOverlay(activeOverlay.id, { subtext: e.target.value })}
              placeholder="Subtext"
              className="w-full bg-studio-bg border border-studio-border rounded px-2 py-1"
            />
            {(activeOverlay.type === 'category-card' || activeOverlay.type === 'feature-card') && (
              <input
                value={(activeOverlay.items || []).join(', ')}
                onChange={(e) =>
                  onUpdateOverlay(activeOverlay.id, {
                    items: e.target.value
                      .split(',')
                      .map((x) => x.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Comma-separated items"
                className="w-full bg-studio-bg border border-studio-border rounded px-2 py-1"
              />
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">Y Position ({activeOverlay.y}%)</label>
                <input
                  type="range"
                  min={10}
                  max={90}
                  value={activeOverlay.y}
                  onChange={(e) => onUpdateOverlay(activeOverlay.id, { y: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Font Size ({activeOverlay.fontSize}px)</label>
                <input
                  type="range"
                  min={18}
                  max={80}
                  value={activeOverlay.fontSize}
                  onChange={(e) => onUpdateOverlay(activeOverlay.id, { fontSize: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">Accent Color</label>
                <input
                  type="color"
                  value={activeOverlay.accentColor}
                  onChange={(e) => onUpdateOverlay(activeOverlay.id, { accentColor: e.target.value })}
                  className="w-full h-7 bg-transparent border border-studio-border rounded cursor-pointer"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Animation</label>
                <select
                  value={activeOverlay.animation}
                  onChange={(e) =>
                    onUpdateOverlay(activeOverlay.id, { animation: e.target.value as AnimationStyle })
                  }
                  className="w-full bg-studio-bg border border-studio-border rounded px-1.5 py-1"
                >
                  <option value="pop">Pop</option>
                  <option value="slide-up">Slide Up</option>
                  <option value="fade">Fade</option>
                  <option value="typewriter">Typewriter</option>
                  <option value="glow-pulse">Glow Pulse</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Audio Mixer */}
      {audioTracks.length > 0 && (
        <section className="space-y-2 border-t border-studio-border pt-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Audio Mixer</h3>
          {audioTracks.map((t) => (
            <div key={t.id} className="p-2 rounded-lg bg-studio-surface border border-studio-border space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white truncate max-w-[165px]">
                  [{t.role.toUpperCase()}] {t.name}
                </span>
                <button onClick={() => onDeleteAudioTrack(t.id)} className="text-slate-400 hover:text-red-400">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <label className="flex justify-between text-[10px] text-slate-400">
                <span>Volume</span>
                <span>{Math.round(t.volume * 100)}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={t.volume}
                onChange={(e) => onUpdateAudioTrack(t.id, { volume: Number(e.target.value) })}
                className="w-full"
              />
              {t.role !== 'voiceover' && (
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <input
                    type="checkbox"
                    checked={t.duckUnderVoiceover}
                    onChange={(e) => onUpdateAudioTrack(t.id, { duckUnderVoiceover: e.target.checked })}
                    className="accent-red-500"
                  />
                  Auto-Duck under Voiceover
                </label>
              )}
            </div>
          ))}
        </section>
      )}
    </aside>
  );
};

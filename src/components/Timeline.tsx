import React, { useState } from 'react';
import { Copy, Plus, Scissors, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { AudioTrack, SceneItem } from '../types/project';

interface TimelineProps {
  scenes: SceneItem[];
  audioTracks: AudioTrack[];
  fps: number;
  currentFrame: number;
  selectedSceneId: string | null;
  onSelectScene: (id: string) => void;
  onSeekFrame: (frame: number) => void;
  onAddScene: () => void;
  onDuplicateScene: (id: string) => void;
  onSplitScene: (id: string) => void;
  onDeleteScene: (id: string) => void;
  onReorderScenes: (fromIndex: number, toIndex: number) => void;
}

export const Timeline: React.FC<TimelineProps> = ({
  scenes,
  audioTracks,
  fps,
  currentFrame,
  selectedSceneId,
  onSelectScene,
  onSeekFrame,
  onAddScene,
  onDuplicateScene,
  onSplitScene,
  onDeleteScene,
  onReorderScenes,
}) => {
  const [pxPerSec, setPxPerSec] = useState(32);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const totalSec = Math.max(5, scenes.reduce((s, x) => s + x.durationSec, 0));
  const playheadPx = (currentFrame / fps) * pxPerSec;

  return (
    <section className="h-56 bg-studio-panel border-t border-studio-border flex flex-col shrink-0">
      {/* Timeline Toolbar */}
      <div className="h-9 px-3 border-b border-studio-border flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onAddScene}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-studio-surface hover:bg-studio-border/70 text-white font-medium"
          >
            <Plus className="w-3.5 h-3.5 text-red-400" /> Add Scene
          </button>
          {selectedSceneId && (
            <>
              <button
                onClick={() => onSplitScene(selectedSceneId)}
                className="flex items-center gap-1 px-2 py-1 rounded bg-studio-surface hover:bg-studio-border/70 text-slate-200"
                title="Split Selected Scene"
              >
                <Scissors className="w-3.5 h-3.5" /> Split
              </button>
              <button
                onClick={() => onDuplicateScene(selectedSceneId)}
                className="flex items-center gap-1 px-2 py-1 rounded bg-studio-surface hover:bg-studio-border/70 text-slate-200"
                title="Duplicate Selected Scene"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicate
              </button>
              <button
                onClick={() => onDeleteScene(selectedSceneId)}
                disabled={scenes.length <= 1}
                className="flex items-center gap-1 px-2 py-1 rounded bg-studio-surface hover:bg-red-500/20 disabled:opacity-30 text-slate-300 hover:text-red-300"
                title="Delete Scene"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 text-slate-400">
          <button onClick={() => setPxPerSec((z) => Math.max(14, z - 6))} className="p-1 hover:text-white">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px]">{pxPerSec}px/s</span>
          <button onClick={() => setPxPerSec((z) => Math.min(80, z + 6))} className="p-1 hover:text-white">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Multi-Track Scrollable Area */}
      <div className="flex-1 overflow-x-auto overflow-y-auto relative p-3 select-none">
        <div
          style={{ width: Math.max(700, totalSec * pxPerSec + 80) }}
          className="relative space-y-2"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = Math.max(0, e.clientX - rect.left);
            onSeekFrame(Math.round((x / pxPerSec) * fps));
          }}
        >
          {/* Playhead */}
          <div
            style={{ left: playheadPx }}
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20 pointer-events-none"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 -ml-1 -mt-1" />
          </div>

          {/* Track 1: Scenes (Drag-and-drop reorderable) */}
          <div className="flex items-center gap-1 h-16">
            {scenes.map((scene, idx) => {
              const w = Math.max(64, scene.durationSec * pxPerSec);
              const isSelected = scene.id === selectedSceneId;
              return (
                <div
                  key={scene.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) onReorderScenes(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectScene(scene.id);
                    onSeekFrame(Math.round(scene.startSec * fps));
                  }}
                  style={{ width: w }}
                  className={`h-full rounded-lg p-2 cursor-pointer border transition flex flex-col justify-between overflow-hidden shrink-0 ${
                    isSelected
                      ? 'bg-red-600/25 border-red-500 text-white'
                      : 'bg-studio-surface border-studio-border text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-[11px] font-bold truncate">{scene.title}</div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>{scene.startSec}s</span>
                    <span>{scene.durationSec}s</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Track 2+: Audio Waveform Tracks */}
          {audioTracks.length === 0 ? (
            <div className="h-12 rounded-lg border border-dashed border-studio-border flex items-center px-3 text-[11px] text-slate-500">
              Audio Track — Upload your exact MP3/WAV voiceover or background music in the Audio tab
            </div>
          ) : (
            audioTracks.map((track) => (
              <div
                key={track.id}
                style={{
                  marginLeft: track.startSec * pxPerSec,
                  width: Math.max(120, track.durationSec * pxPerSec),
                }}
                className={`h-12 rounded-lg border px-2 py-1 flex flex-col justify-between overflow-hidden ${
                  track.role === 'voiceover'
                    ? 'bg-emerald-500/15 border-emerald-500/40'
                    : 'bg-cyan-500/15 border-cyan-500/40'
                }`}
              >
                <div className="text-[10px] font-bold text-white truncate">
                  {track.role.toUpperCase()}: {track.name} ({track.durationSec}s)
                </div>
                <div className="flex items-end gap-[2px] h-5">
                  {track.waveform.map((v, i) => (
                    <div
                      key={i}
                      style={{ height: `${Math.max(12, Math.round(v * 100))}%` }}
                      className={`flex-1 rounded-sm ${
                        track.role === 'voiceover' ? 'bg-emerald-400/80' : 'bg-cyan-400/80'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};

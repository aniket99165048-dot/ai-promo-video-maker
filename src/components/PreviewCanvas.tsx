import React, { useEffect, useMemo, useRef } from 'react';
import { Player, PlayerRef } from '@remotion/player';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { PromoComposition } from '../remotion/PromoComposition';
import { getDimensions, PromoProject } from '../types/project';

interface PreviewCanvasProps {
  project: PromoProject;
  currentFrame: number;
  isPlaying: boolean;
  onFrameChange: (frame: number) => void;
  onTogglePlay: (playing: boolean) => void;
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({
  project,
  currentFrame,
  isPlaying,
  onFrameChange,
  onTogglePlay,
}) => {
  const playerRef = useRef<PlayerRef>(null);
  const lastUiSyncRef = useRef<number>(0);

  const totalSec = Math.max(1, project.scenes.reduce((sum, s) => sum + s.durationSec, 0));
  const durationInFrames = Math.max(1, Math.round(totalSec * project.fps));

  // Use 720p base scaled down for smooth preview (export still uses full 1080p/4K)
  const dims = useMemo(() => {
    const d = getDimensions(project.aspectRatio, '720p');
    return { width: Math.round(d.width * 0.75), height: Math.round(d.height * 0.75) };
  }, [project.aspectRatio]);

  const inputProps = useMemo(() => ({ project }), [project]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || isPlaying) return;
    if (Math.abs(player.getCurrentFrame() - currentFrame) > 1) {
      player.seekTo(Math.min(durationInFrames - 1, Math.max(0, currentFrame)));
    }
  }, [currentFrame, durationInFrames, isPlaying]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    if (isPlaying) player.play();
    else player.pause();
  }, [isPlaying]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrame = () => {
      const now = performance.now();
      // Sync playhead UI ~5 times/sec instead of 30 times/sec to prevent lag
      if (now - lastUiSyncRef.current > 180) {
        lastUiSyncRef.current = now;
        onFrameChange(player.getCurrentFrame());
      }
    };
    const onPlay = () => onTogglePlay(true);
    const onPause = () => {
      onFrameChange(player.getCurrentFrame());
      onTogglePlay(false);
    };

    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);
    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
    };
  }, [onFrameChange, onTogglePlay]);

  const currentSec = (currentFrame / project.fps).toFixed(2);
  const aspectStyle =
    project.aspectRatio === '9:16'
      ? { width: 'min(320px, 100%)', aspectRatio: '9 / 16' }
      : project.aspectRatio === '16:9'
      ? { width: 'min(680px, 100%)', aspectRatio: '16 / 9' }
      : project.aspectRatio === '1:1'
      ? { width: 'min(440px, 100%)', aspectRatio: '1 / 1' }
      : { width: 'min(380px, 100%)', aspectRatio: '4 / 5' };

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-[#06080d] p-4 overflow-hidden relative">
      <div
        style={aspectStyle}
        className="rounded-xl overflow-hidden border border-studio-border shadow-2xl shadow-black/70 bg-black flex items-center justify-center"
      >
        <Player
          ref={playerRef}
          component={PromoComposition}
          inputProps={inputProps}
          durationInFrames={durationInFrames}
          compositionWidth={dims.width}
          compositionHeight={dims.height}
          fps={project.fps}
          style={{ width: '100%', height: '100%' }}
          controls={false}
          loop
        />
      </div>

      {/* Transport Controls */}
      <div className="mt-3 flex items-center gap-2 bg-studio-panel border border-studio-border px-3 py-1.5 rounded-full">
        <button
          onClick={() => onFrameChange(0)}
          title="Restart"
          className="p-1.5 rounded-full hover:bg-studio-surface text-slate-300"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onFrameChange(Math.max(0, currentFrame - 1))}
          title="Previous Frame"
          className="p-1.5 rounded-full hover:bg-studio-surface text-slate-300"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => onTogglePlay(!isPlaying)}
          className="p-2 rounded-full bg-red-600 hover:bg-red-500 text-white"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <button
          onClick={() => onFrameChange(Math.min(durationInFrames - 1, currentFrame + 1))}
          title="Next Frame"
          className="p-1.5 rounded-full hover:bg-studio-surface text-slate-300"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <span className="text-xs font-mono text-slate-300 pl-2 pr-1">
          {currentSec}s / {totalSec.toFixed(1)}s
        </span>
      </div>
    </div>
  );
};

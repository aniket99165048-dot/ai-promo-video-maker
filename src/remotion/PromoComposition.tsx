import React from 'react';
import { AbsoluteFill, Audio, Sequence, useVideoConfig } from 'remotion';
import { PromoProject } from '../types/project';
import { SceneRenderer } from './SceneRenderer';

export interface PromoCompositionProps {
  project: PromoProject;
}

export const PromoComposition: React.FC<PromoCompositionProps> = ({ project }) => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: '#05070e' }}>
      {project.scenes.map((scene) => {
        const from = Math.max(0, Math.round(scene.startSec * fps));
        const durationInFrames = Math.max(1, Math.round(scene.durationSec * fps));
        return (
          <Sequence key={scene.id} from={from} durationInFrames={durationInFrames}>
            <SceneRenderer
              scene={scene}
              presenter={project.presenter}
              subtitlesEnabled={project.subtitlesEnabled}
            />
          </Sequence>
        );
      })}

      {/* Exact Audio Track Preservation */}
      {project.audioTracks.map((track) => {
        if (!track.objectUrl) return null;
        const from = Math.max(0, Math.round(track.startSec * fps));
        const startFrom = Math.max(0, Math.round(track.trimStartSec * fps));
        const hasVoiceover = project.audioTracks.some((t) => t.role === 'voiceover' && t.objectUrl);
        const effectiveVol =
          track.role !== 'voiceover' && track.duckUnderVoiceover && hasVoiceover
            ? track.volume * 0.28
            : track.volume;

        return (
          <Sequence key={track.id} from={from}>
            <Audio src={track.objectUrl} startFrom={startFrom} volume={effectiveVol} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

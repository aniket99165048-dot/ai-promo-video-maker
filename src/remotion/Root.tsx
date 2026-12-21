import React from 'react';
import { Composition } from 'remotion';
import { createExampleFlixivoProject } from '../data/presets';
import { getDimensions, PromoProject } from '../types/project';
import { PromoComposition } from './PromoComposition';

const defaultProject: PromoProject = createExampleFlixivoProject();

export const RemotionRoot: React.FC = () => {
  const totalSec = Math.max(1, defaultProject.scenes.reduce((s, x) => s + x.durationSec, 0));
  const dims = getDimensions(defaultProject.aspectRatio, defaultProject.resolution);

  return (
    <Composition
      id="PromoMaster"
      component={PromoComposition as unknown as React.ComponentType<Record<string, unknown>>}
      durationInFrames={Math.round(totalSec * defaultProject.fps)}
      fps={defaultProject.fps}
      width={dims.width}
      height={dims.height}
      defaultProps={{ project: defaultProject }}
      calculateMetadata={({ props }) => {
        const p = (props.project as PromoProject | undefined) || defaultProject;
        const sec = Math.max(1, p.scenes.reduce((s, x) => s + x.durationSec, 0));
        const d = getDimensions(p.aspectRatio, p.resolution);
        return {
          durationInFrames: Math.round(sec * p.fps),
          fps: p.fps,
          width: d.width,
          height: d.height,
        };
      }}
    />
  );
};

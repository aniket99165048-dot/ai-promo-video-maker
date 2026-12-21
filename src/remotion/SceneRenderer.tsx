import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig, Video } from 'remotion';
import { BACKGROUND_PRESETS } from '../data/presets';
import { OverlayElement, PresenterAsset, SceneItem } from '../types/project';

interface SceneRendererProps {
  scene: SceneItem;
  presenter: PresenterAsset;
  subtitlesEnabled: boolean;
}

const OverlayCard: React.FC<{ overlay: OverlayElement; fps: number; localFrame: number }> = ({
  overlay,
  fps,
  localFrame,
}) => {
  const startFrame = Math.round(overlay.startOffsetSec * fps);
  const endFrame = Math.round((overlay.startOffsetSec + overlay.durationSec) * fps);
  if (localFrame < startFrame || localFrame > endFrame) return null;

  const relFrame = localFrame - startFrame;
  const enter = spring({ frame: relFrame, fps, config: { damping: 14, stiffness: 140 } });
  const fadeOut = interpolate(localFrame, [endFrame - Math.round(fps * 0.25), endFrame], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const translateY =
    overlay.animation === 'slide-up' ? interpolate(enter, [0, 1], [48, 0]) : 0;
  const scaleAnim =
    overlay.animation === 'pop' ? interpolate(enter, [0, 1], [0.82, 1]) : 1;
  const pulse =
    overlay.animation === 'glow-pulse' ? 1 + Math.sin(relFrame * 0.2) * 0.025 : 1;

  const visibleText =
    overlay.animation === 'typewriter'
      ? overlay.text.slice(0, Math.max(1, Math.floor((relFrame / Math.max(1, fps * 0.8)) * overlay.text.length)))
      : overlay.text;

  return (
    <div
      style={{
        position: 'absolute',
        left: `${overlay.x}%`,
        top: `${overlay.y}%`,
        width: `${overlay.width}%`,
        transform: `translate(-50%, -50%) translateY(${translateY}px) scale(${overlay.scale * scaleAnim * pulse})`,
        opacity: overlay.opacity * Math.min(1, enter) * fadeOut,
        backgroundColor: overlay.backgroundColor,
        border: `3px solid ${overlay.accentColor}`,
        boxShadow: `0 0 32px ${overlay.accentColor}55, 0 18px 40px rgba(0,0,0,0.55)`,
        borderRadius: 24,
        padding: '22px 28px',
        textAlign: 'center',
        fontFamily: overlay.fontFamily,
        backdropFilter: 'blur(12px)',
      }}
    >
      {overlay.logoObjectUrl && (
        <Img
          src={overlay.logoObjectUrl}
          style={{ height: 54, objectFit: 'contain', margin: '0 auto 10px' }}
        />
      )}

      {overlay.type === 'subscribe-badge' && (
        <div
          style={{
            display: 'inline-block',
            backgroundColor: overlay.accentColor,
            color: '#fff',
            fontWeight: 800,
            fontSize: 18,
            letterSpacing: 2,
            padding: '6px 16px',
            borderRadius: 999,
            marginBottom: 8,
          }}
        >
          SUBSCRIBE & SAVE
        </div>
      )}

      <div
        style={{
          color: overlay.color,
          fontSize: overlay.fontSize,
          fontWeight: 900,
          lineHeight: 1.1,
          letterSpacing: '-0.02em',
        }}
      >
        {visibleText}
      </div>

      {overlay.subtext && (
        <div
          style={{
            color: '#cbd5e1',
            fontSize: Math.max(18, Math.round(overlay.fontSize * 0.5)),
            fontWeight: 600,
            marginTop: 8,
          }}
        >
          {overlay.subtext}
        </div>
      )}

      {overlay.items && overlay.items.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 10,
            marginTop: 16,
          }}
        >
          {overlay.items.map((item, idx) => (
            <span
              key={idx}
              style={{
                padding: '8px 16px',
                borderRadius: 12,
                backgroundColor: `${overlay.accentColor}26`,
                border: `1.5px solid ${overlay.accentColor}`,
                color: '#fff',
                fontWeight: 700,
                fontSize: 22,
              }}
            >
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const SceneRenderer: React.FC<SceneRendererProps> = ({
  scene,
  presenter,
  subtitlesEnabled,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const presetMeta = BACKGROUND_PRESETS.find((b) => b.id === scene.background.preset) || BACKGROUND_PRESETS[0];

  const transFrames = Math.max(1, Math.round(scene.transitionDurationSec * fps));
  const transProgress = interpolate(frame, [0, transFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const zoom = interpolate(frame, [0, durationInFrames], [1, scene.background.cameraZoom], {
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, [0, durationInFrames], [0, scene.background.cameraPanX]);
  const panY = interpolate(frame, [0, durationInFrames], [0, scene.background.cameraPanY]);

  let transitionStyle: React.CSSProperties = {};
  if (scene.transitionIn === 'fade') transitionStyle = { opacity: transProgress };
  if (scene.transitionIn === 'slide-left')
    transitionStyle = { transform: `translateX(${(1 - transProgress) * 100}%)` };
  if (scene.transitionIn === 'slide-up')
    transitionStyle = { transform: `translateY(${(1 - transProgress) * 100}%)` };
  if (scene.transitionIn === 'zoom-in')
    transitionStyle = { opacity: transProgress, transform: `scale(${0.92 + transProgress * 0.08})` };
  if (scene.transitionIn === 'wipe')
    transitionStyle = { clipPath: `inset(0 ${(1 - transProgress) * 100}% 0 0)` };

  const presenterWrapperStyle: React.CSSProperties =
    scene.presenterLayout === 'pip-bottom-right'
      ? {
          position: 'absolute',
          right: 36,
          bottom: 36,
          width: '36%',
          height: '36%',
          borderRadius: 24,
          overflow: 'hidden',
          border: `3px solid ${presetMeta.accentHex}`,
          boxShadow: '0 20px 50px rgba(0,0,0,0.65)',
        }
      : scene.presenterLayout === 'split-top'
      ? {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '58%',
          overflow: 'hidden',
        }
      : {
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
        };

  return (
    <AbsoluteFill style={{ backgroundColor: '#05070e', overflow: 'hidden', ...transitionStyle }}>
      {/* Background Layer */}
      <AbsoluteFill
        style={{
          background: presetMeta.gradient,
          transform: `scale(${zoom}) translate(${panX}px, ${panY}px)`,
          filter: `blur(${scene.background.blur}px) saturate(${scene.background.saturation}) contrast(${scene.background.contrast})`,
        }}
      >
        {scene.background.preset === 'custom' && scene.background.customObjectUrl && (
          scene.background.customMediaType === 'video' ? (
            <Video
              src={scene.background.customObjectUrl}
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <Img
              src={scene.background.customObjectUrl}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )
        )}
      </AbsoluteFill>

      {/* Light Glow */}
      {scene.background.lightGlow && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at ${50 + Math.sin(frame * 0.04) * 14}% 22%, ${presetMeta.glowHex}44 0%, transparent 62%)`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Animated Particles */}
      {scene.background.particles && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const x = ((i * 137) % 90) + 5;
            const y = ((i * 73 + frame * (0.4 + (i % 3) * 0.25)) % 110) - 5;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: `${x}%`,
                  top: `${y}%`,
                  width: 6 + (i % 3) * 4,
                  height: 6 + (i % 3) * 4,
                  borderRadius: '50%',
                  backgroundColor: i % 2 === 0 ? presetMeta.accentHex : presetMeta.glowHex,
                  opacity: 0.35,
                  filter: 'blur(1px)',
                }}
              />
            );
          })}
        </AbsoluteFill>
      )}

      {/* Optional Scene B-Roll Media */}
      {scene.mediaObjectUrl && (
        <AbsoluteFill style={{ opacity: 0.85 }}>
          {scene.mediaType === 'video' ? (
            <Video src={scene.mediaObjectUrl} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <Img src={scene.mediaObjectUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          )}
        </AbsoluteFill>
      )}

      {/* Presenter Layer */}
      {scene.showPresenter && presenter.objectUrl && (
        <div style={presenterWrapperStyle}>
          {presenter.kind === 'static-photo' ? (
            <Img
              src={presenter.objectUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${presenter.scale}) translate(${presenter.offsetX}px, ${presenter.offsetY}px)`,
              }}
            />
          ) : (
            <Video
              src={presenter.objectUrl}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${presenter.scale}) translate(${presenter.offsetX}px, ${presenter.offsetY}px)`,
              }}
            />
          )}
        </div>
      )}

      {/* Background Dimming */}
      {scene.background.dim > 0 && (
        <AbsoluteFill style={{ backgroundColor: `rgba(0,0,0,${scene.background.dim})`, pointerEvents: 'none' }} />
      )}

      {/* Animated Overlays */}
      {scene.overlays.map((ov) => (
        <OverlayCard key={ov.id} overlay={ov} fps={fps} localFrame={frame} />
      ))}

      {/* Optional Subtitles (Off by default unless explicitly enabled) */}
      {subtitlesEnabled && scene.scriptSegment && (
        <div
          style={{
            position: 'absolute',
            bottom: 42,
            left: '6%',
            right: '6%',
            textAlign: 'center',
            backgroundColor: 'rgba(0,0,0,0.72)',
            color: '#fff',
            fontSize: 28,
            fontWeight: 700,
            padding: '12px 20px',
            borderRadius: 14,
          }}
        >
          {scene.scriptSegment}
        </div>
      )}
    </AbsoluteFill>
  );
};

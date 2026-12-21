import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ExportModal } from './components/ExportModal';
import { LeftSidebar } from './components/LeftSidebar';
import { PreviewCanvas } from './components/PreviewCanvas';
import { RightInspector } from './components/RightInspector';
import { Timeline } from './components/Timeline';
import { TopBar } from './components/TopBar';
import { createExampleFlixivoProject, defaultBackground } from './data/presets';
import {
  AspectRatio,
  BackgroundPresetId,
  ExportFps,
  ExportResolution,
  LocalEngineStatus,
  OverlayElement,
  OverlayType,
  PresenterAsset,
  PromoProject,
  SceneItem,
  TemplateId,
} from './types/project';
import { analyzeAudioFile, validateAudioFile, validateVideoFile } from './utils/audioEngine';
import {
  checkLocalEngineStatus,
  requestSadTalkerGeneration,
  requestWav2LipSync,
} from './utils/localEngineClient';
import { generateScenesFromScript, recomputeSceneStarts } from './utils/scriptAnalyzer';
import {
  deleteProject,
  exportProjectJson,
  getAssetBlob,
  hydrateProjectAssets,
  listProjects,
  loadProject,
  saveAssetBlob,
  saveProject,
} from './utils/storage';

export default function App() {
  const [project, setProject] = useState<PromoProject>(() => createExampleFlixivoProject());
  const [savedProjects, setSavedProjects] = useState<PromoProject[]>([]);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>('scene-1');
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [lastSavedText, setLastSavedText] = useState('Autosave ready');
  const [toast, setToast] = useState<string | null>(null);

  const [historyPast, setHistoryPast] = useState<PromoProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<PromoProject[]>([]);

  const [engineStatus, setEngineStatus] = useState<LocalEngineStatus>({
    online: false,
    url: 'http://localhost:4848',
    ffmpegAvailable: false,
    remotionAvailable: false,
    pythonAvailable: false,
    gpuName: null,
    wav2lipReady: false,
    sadtalkerReady: false,
  });

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 4000);
  }, []);

  const commitChange = useCallback((updater: (prev: PromoProject) => PromoProject) => {
    setProject((prev) => {
      const next = updater(prev);
      setHistoryPast((h) => [...h.slice(-24), prev]);
      setHistoryFuture([]);
      return next;
    });
  }, []);

  // Load saved projects + check local engine on boot
  useEffect(() => {
    (async () => {
      const list = await listProjects();
      if (list.length > 0) {
        setSavedProjects(list);
        const hydrated = await loadProject(list[0].id);
        if (hydrated) {
          setProject(hydrated);
          setSelectedSceneId(hydrated.scenes[0]?.id || null);
        }
      } else {
        const starter = createExampleFlixivoProject();
        await saveProject(starter);
        setSavedProjects([starter]);
      }
      const status = await checkLocalEngineStatus();
      setEngineStatus(status);
    })();
  }, []);

  // Autosave debounce
  const saveTimer = useRef<number | null>(null);
  useEffect(() => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      await saveProject(project);
      const list = await listProjects();
      setSavedProjects(list);
      setLastSavedText(`Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    }, 1200);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [project]);

  const selectedScene = project.scenes.find((s) => s.id === selectedSceneId) || project.scenes[0] || null;

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryPast((h) => h.slice(0, -1));
    setHistoryFuture((f) => [project, ...f]);
    setProject(prev);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((h) => [...h, project]);
    setProject(next);
  };

  const handleUploadPresenter = async (
    file: File,
    kind: 'uploaded-video' | 'static-photo' | 'ai-generated-video'
  ) => {
    if (kind !== 'static-photo') {
      const err = validateVideoFile(file);
      if (err) return notify(err);
    }
    const { key, objectUrl } = await saveAssetBlob(file, file.name);
    commitChange((p) => ({
      ...p,
      presenter: {
        ...p.presenter,
        name: file.name,
        kind,
        assetKey: key,
        objectUrl,
        mimeType: file.type,
        aiEngineUsed: kind === 'ai-generated-video' ? 'imported-ai' : 'none',
      },
    }));
    notify(`Presenter updated (${kind === 'static-photo' ? 'Static Photo' : 'Video'}).`);
  };

  const handleRunAiPresenter = async (engine: 'wav2lip' | 'sadtalker') => {
    if (!project.presenter.consentConfirmed) {
      throw new Error('Please confirm likeness permission checkbox first.');
    }
    const vo = project.audioTracks.find((t) => t.role === 'voiceover' && t.assetKey);
    if (!vo || !vo.assetKey) throw new Error('Upload a voiceover MP3/WAV first.');
    if (!project.presenter.assetKey) throw new Error('Upload a presenter video or photo first.');

    const presenterBlob = await getAssetBlob(project.presenter.assetKey);
    const audioBlob = await getAssetBlob(vo.assetKey);
    if (!presenterBlob || !audioBlob) throw new Error('Missing stored presenter or voiceover blob.');

    const outputBlob =
      engine === 'wav2lip'
        ? await requestWav2LipSync(presenterBlob, audioBlob, true, engineStatus.url)
        : await requestSadTalkerGeneration(presenterBlob, audioBlob, true, engineStatus.url);

    const outName = `ai-presenter-${engine}-${Date.now()}.mp4`;
    const { key, objectUrl } = await saveAssetBlob(outputBlob, outName);
    commitChange((p) => ({
      ...p,
      presenter: {
        ...p.presenter,
        name: outName,
        kind: 'ai-generated-video',
        assetKey: key,
        objectUrl,
        aiEngineUsed: engine,
      },
    }));
  };

  const handleUploadAudio = async (file: File, role: 'voiceover' | 'music' | 'sfx') => {
    const err = validateAudioFile(file);
    if (err) return notify(err);
    try {
      const meta = await analyzeAudioFile(file);
      const { key, objectUrl } = await saveAssetBlob(file, file.name);
      commitChange((p) => {
        const filtered = role === 'voiceover' ? p.audioTracks.filter((t) => t.role !== 'voiceover') : p.audioTracks;
        return {
          ...p,
          audioTracks: [
            ...filtered,
            {
              id: `aud-${Date.now()}`,
              role,
              name: file.name,
              assetKey: key,
              objectUrl,
              durationSec: meta.durationSec,
              startSec: 0,
              trimStartSec: 0,
              trimEndSec: meta.durationSec,
              volume: role === 'voiceover' ? 1 : 0.45,
              fadeInSec: role === 'music' ? 1 : 0,
              fadeOutSec: role === 'music' ? 1.5 : 0,
              duckUnderVoiceover: role !== 'voiceover',
              waveform: meta.waveform,
              lockedExactAudio: role === 'voiceover',
            },
          ],
        };
      });
      notify(`Loaded ${role}: ${file.name} (${meta.durationSec}s)`);
    } catch {
      notify('Could not decode audio file. Please try standard MP3 or WAV.');
    }
  };

  const handleUploadMedia = async (file: File) => {
    const type: 'video' | 'image' | 'audio' = file.type.startsWith('video/')
      ? 'video'
      : file.type.startsWith('audio/')
      ? 'audio'
      : 'image';
    const { key, objectUrl } = await saveAssetBlob(file, file.name);
    commitChange((p) => ({
      ...p,
      mediaLibrary: [
        {
          key,
          name: file.name,
          type,
          mimeType: file.type,
          sizeBytes: file.size,
          createdAt: Date.now(),
          objectUrl,
        },
        ...p.mediaLibrary,
      ],
    }));
    notify(`Added ${file.name} to Media Library.`);
  };

  const handleGenerateFromScript = () => {
    const vo = project.audioTracks.find((t) => t.role === 'voiceover');
    const scenes = generateScenesFromScript(project.fullScript, {
      targetTotalDurationSec: vo?.durationSec,
      brandName: project.brandName,
      brandUrl: project.brandUrl,
      brandColor: project.brandPrimaryColor,
    });
    if (scenes.length === 0) return notify('Enter a script before generating scenes.');
    commitChange((p) => ({ ...p, scenes }));
    setSelectedSceneId(scenes[0].id);
    notify(`Generated ${scenes.length} timed scenes from your script.`);
  };

  const updateSelectedScene = (patch: Partial<SceneItem>) => {
    if (!selectedScene) return;
    commitChange((p) => ({
      ...p,
      scenes: recomputeSceneStarts(
        p.scenes.map((s) => (s.id === selectedScene.id ? { ...s, ...patch } : s))
      ),
    }));
  };

  const handleAddOverlay = (type: OverlayType) => {
    if (!selectedScene) return;
    const newOv: OverlayElement = {
      id: `ov-${Date.now()}`,
      type,
      text: type === 'url-card' ? project.brandUrl : type.replace('-', ' ').toUpperCase(),
      subtext: type === 'end-screen' ? 'SAVE NOW & SUBSCRIBE!' : 'Editable caption text',
      items:
        type === 'category-card' || type === 'feature-card'
          ? ['Feature 1', 'Feature 2', 'Feature 3']
          : undefined,
      x: 50,
      y: 72,
      width: 86,
      scale: 1,
      opacity: 1,
      startOffsetSec: 0.2,
      durationSec: Math.max(1.5, selectedScene.durationSec - 0.3),
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: 38,
      color: '#ffffff',
      accentColor: project.brandPrimaryColor,
      backgroundColor: 'rgba(10, 14, 24, 0.88)',
      animation: 'pop',
    };
    updateSelectedScene({ overlays: [...selectedScene.overlays, newOv] });
    setSelectedOverlayId(newOv.id);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-studio-bg text-slate-100 overflow-hidden">
      <TopBar
        project={project}
        savedProjects={savedProjects}
        engineStatus={engineStatus}
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        lastSavedText={lastSavedText}
        onRename={(name) => commitChange((p) => ({ ...p, name }))}
        onChangeRatio={(aspectRatio: AspectRatio) => commitChange((p) => ({ ...p, aspectRatio }))}
        onChangeFps={(fps: ExportFps) => commitChange((p) => ({ ...p, fps }))}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onNewProject={async () => {
          const fresh = {
            ...createExampleFlixivoProject(),
            id: `proj-${Date.now()}`,
            name: `Promo Project ${savedProjects.length + 1}`,
          };
          await saveProject(fresh);
          setProject(fresh);
          setSelectedSceneId(fresh.scenes[0]?.id || null);
          setSavedProjects(await listProjects());
          notify('Created new project.');
        }}
        onOpenProject={async (id) => {
          const loaded = await loadProject(id);
          if (loaded) {
            setProject(loaded);
            setSelectedSceneId(loaded.scenes[0]?.id || null);
            notify(`Opened ${loaded.name}`);
          }
        }}
        onSaveProject={async () => {
          await saveProject(project);
          setSavedProjects(await listProjects());
          notify('Project saved to IndexedDB.');
        }}
        onDuplicateProject={async () => {
          const dup: PromoProject = {
            ...project,
            id: `proj-${Date.now()}`,
            name: `${project.name} (Copy)`,
            updatedAt: Date.now(),
          };
          await saveProject(dup);
          setProject(dup);
          setSavedProjects(await listProjects());
          notify('Project duplicated.');
        }}
        onDeleteProject={async () => {
          if (savedProjects.length <= 1) return notify('Cannot delete the only project.');
          await deleteProject(project.id);
          const rest = await listProjects();
          setSavedProjects(rest);
          const next = await loadProject(rest[0].id);
          if (next) setProject(next);
          notify('Project deleted.');
        }}
        onExportJson={() => {
          const blob = new Blob([exportProjectJson(project)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
          a.click();
        }}
        onImportJson={async (file) => {
          try {
            const parsed = JSON.parse(await file.text()) as PromoProject;
            const hydrated = await hydrateProjectAssets({ ...parsed, id: `proj-${Date.now()}` });
            await saveProject(hydrated);
            setProject(hydrated);
            setSavedProjects(await listProjects());
            notify('Imported project JSON.');
          } catch {
            notify('Invalid project JSON file.');
          }
        }}
        onOpenExportModal={() => setShowExport(true)}
        onRefreshEngine={async () => {
          const st = await checkLocalEngineStatus();
          setEngineStatus(st);
          notify(st.online ? 'Connected to Local Processing Engine.' : 'Local Engine offline — using Browser Mode.');
        }}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftSidebar
          project={project}
          selectedScene={selectedScene}
          engineStatus={engineStatus}
          onUpdateScript={(fullScript) => commitChange((p) => ({ ...p, fullScript }))}
          onGenerateFromScript={handleGenerateFromScript}
          onToggleExactAudio={(exactAudioMode) => commitChange((p) => ({ ...p, exactAudioMode }))}
          onToggleSubtitles={(subtitlesEnabled) => commitChange((p) => ({ ...p, subtitlesEnabled }))}
          onUploadPresenter={handleUploadPresenter}
          onUpdatePresenterConsent={(consentConfirmed, consentNote) =>
            commitChange((p) => ({
              ...p,
              presenter: { ...p.presenter, consentConfirmed, consentNote },
            }))
          }
          onRunAiPresenter={handleRunAiPresenter}
          onUploadAudio={handleUploadAudio}
          onUploadMedia={handleUploadMedia}
          onAttachMediaToScene={(mediaAssetKey, mediaObjectUrl, mediaType) =>
            updateSelectedScene({ mediaAssetKey, mediaObjectUrl, mediaType })
          }
          onSelectBackground={(preset: BackgroundPresetId) =>
            selectedScene && updateSelectedScene({ background: { ...selectedScene.background, preset } })
          }
          onUploadCustomBackground={async (file) => {
            if (!selectedScene) return;
            const { key, objectUrl } = await saveAssetBlob(file, file.name);
            updateSelectedScene({
              background: {
                ...selectedScene.background,
                preset: 'custom',
                customAssetKey: key,
                customObjectUrl: objectUrl,
                customMediaType: file.type.startsWith('video/') ? 'video' : 'image',
              },
            });
          }}
          onAddOverlay={handleAddOverlay}
          onApplyTemplate={(template: TemplateId) => updateSelectedScene({ template })}
        />

        <PreviewCanvas
          project={project}
          currentFrame={currentFrame}
          isPlaying={isPlaying}
          onFrameChange={setCurrentFrame}
          onTogglePlay={setIsPlaying}
        />

        <RightInspector
          scene={selectedScene}
          selectedOverlayId={selectedOverlayId}
          presenter={project.presenter}
          audioTracks={project.audioTracks}
          onUpdateScene={updateSelectedScene}
          onSelectOverlay={setSelectedOverlayId}
          onUpdateOverlay={(ovId, patch) =>
            selectedScene &&
            updateSelectedScene({
              overlays: selectedScene.overlays.map((o) => (o.id === ovId ? { ...o, ...patch } : o)),
            })
          }
          onDeleteOverlay={(ovId) =>
            selectedScene &&
            updateSelectedScene({
              overlays: selectedScene.overlays.filter((o) => o.id !== ovId),
            })
          }
          onUpdatePresenter={(patch: Partial<PresenterAsset>) =>
            commitChange((p) => ({ ...p, presenter: { ...p.presenter, ...patch } }))
          }
          onUpdateAudioTrack={(id, patch) =>
            commitChange((p) => ({
              ...p,
              audioTracks: p.audioTracks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
            }))
          }
          onDeleteAudioTrack={(id) =>
            commitChange((p) => ({
              ...p,
              audioTracks: p.audioTracks.filter((t) => t.id !== id),
            }))
          }
        />
      </div>

      <Timeline
        scenes={project.scenes}
        audioTracks={project.audioTracks}
        fps={project.fps}
        currentFrame={currentFrame}
        selectedSceneId={selectedScene?.id || null}
        onSelectScene={setSelectedSceneId}
        onSeekFrame={setCurrentFrame}
        onAddScene={() => {
          const newScene: SceneItem = {
            id: `scene-${Date.now()}`,
            title: `Scene ${project.scenes.length + 1}`,
            description: 'Custom scene',
            scriptSegment: '',
            startSec: 0,
            durationSec: 5,
            template: 'product-showcase',
            showPresenter: true,
            presenterLayout: 'full',
            background: defaultBackground('modern-tech-studio'),
            overlays: [],
            transitionIn: 'fade',
            transitionDurationSec: 0.4,
          };
          commitChange((p) => ({ ...p, scenes: recomputeSceneStarts([...p.scenes, newScene]) }));
          setSelectedSceneId(newScene.id);
        }}
        onDuplicateScene={(id) => {
          const idx = project.scenes.findIndex((s) => s.id === id);
          if (idx < 0) return;
          const copy: SceneItem = {
            ...project.scenes[idx],
            id: `scene-${Date.now()}`,
            title: `${project.scenes[idx].title} (Copy)`,
            overlays: project.scenes[idx].overlays.map((o) => ({ ...o, id: `ov-${Date.now()}-${Math.random()}` })),
          };
          const next = [...project.scenes];
          next.splice(idx + 1, 0, copy);
          commitChange((p) => ({ ...p, scenes: recomputeSceneStarts(next) }));
        }}
        onSplitScene={(id) => {
          const idx = project.scenes.findIndex((s) => s.id === id);
          if (idx < 0) return;
          const orig = project.scenes[idx];
          if (orig.durationSec < 2) return notify('Scene is too short to split.');
          const half = Number((orig.durationSec / 2).toFixed(1));
          const partA: SceneItem = { ...orig, durationSec: half };
          const partB: SceneItem = {
            ...orig,
            id: `scene-${Date.now()}`,
            title: `${orig.title} (Part 2)`,
            durationSec: Number((orig.durationSec - half).toFixed(1)),
          };
          const next = [...project.scenes];
          next.splice(idx, 1, partA, partB);
          commitChange((p) => ({ ...p, scenes: recomputeSceneStarts(next) }));
        }}
        onDeleteScene={(id) => {
          if (project.scenes.length <= 1) return;
          const next = recomputeSceneStarts(project.scenes.filter((s) => s.id !== id));
          commitChange((p) => ({ ...p, scenes: next }));
          setSelectedSceneId(next[0]?.id || null);
        }}
        onReorderScenes={(from, to) => {
          const list = [...project.scenes];
          const [moved] = list.splice(from, 1);
          list.splice(to, 0, moved);
          commitChange((p) => ({ ...p, scenes: recomputeSceneStarts(list) }));
        }}
      />

      {showExport && (
        <ExportModal
          project={project}
          engineStatus={engineStatus}
          onChangeResolution={(resolution: ExportResolution) => commitChange((p) => ({ ...p, resolution }))}
          onChangeFps={(fps: ExportFps) => commitChange((p) => ({ ...p, fps }))}
          onClose={() => setShowExport(false)}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-studio-surface border border-red-500/40 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

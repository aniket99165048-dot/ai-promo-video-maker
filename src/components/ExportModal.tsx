import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Loader2, Music, Server, X } from 'lucide-react';
import { ExportFps, ExportResolution, LocalEngineStatus, PromoProject } from '../types/project';
import { estimateFileSizeMb, exportProjectInBrowser, ExportProgress } from '../utils/browserExporter';
import { requestLocalRemotionRender } from '../utils/localEngineClient';
import { saveProject } from '../utils/storage';

interface ExportModalProps {
  project: PromoProject;
  engineStatus: LocalEngineStatus;
  onChangeResolution: (res: ExportResolution) => void;
  onChangeFps: (fps: ExportFps) => void;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  engineStatus,
  onChangeResolution,
  onChangeFps,
  onClose,
}) => {
  const [engineChoice, setEngineChoice] = useState<'browser' | 'local'>(
    engineStatus.online && engineStatus.remotionAvailable ? 'local' : 'browser'
  );
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState<string>('promo.mp4');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const estimatedMb = estimateFileSizeMb(project);
  const voiceoverTrack = project.audioTracks.find((t) => t.role === 'voiceover' && t.objectUrl);

  const handleExport = async () => {
    setErrorMsg(null);
    setDownloadUrl(null);
    try {
      // Save project before export for safety
      await saveProject(project);

      if (engineChoice === 'local') {
        setProgress({
          phase: 'rendering',
          percent: 30,
          message: 'Sending project to Local Remotion CLI & FFmpeg engine...',
        });
        const blob = await requestLocalRemotionRender(project, engineStatus.url);
        const url = URL.createObjectURL(blob);
        setDownloadUrl(url);
        setDownloadName(`${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp4`);
        setProgress({ phase: 'done', percent: 100, message: 'Local Remotion 1080p MP4 ready (no watermark).' });
      } else {
        const result = await exportProjectInBrowser(project, setProgress);
        const url = URL.createObjectURL(result.blob);
        setDownloadUrl(url);
        setDownloadName(result.filename);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed unexpectedly.';
      setErrorMsg(msg);
      setProgress({ phase: 'error', percent: 0, message: msg });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-studio-panel border border-studio-border rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-studio-border flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Export Video (Watermark-Free)</h2>
            <p className="text-xs text-slate-400">H.264 MP4 + AAC Audio • Auto-saves project before rendering</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-studio-surface text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Resolution</label>
              <select
                value={project.resolution}
                onChange={(e) => onChangeResolution(e.target.value as ExportResolution)}
                className="w-full bg-studio-surface border border-studio-border rounded-lg px-3 py-2 text-sm"
              >
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
                <option value="4k">4K UHD (Device Dependent)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Frame Rate</label>
              <select
                value={project.fps}
                onChange={(e) => onChangeFps(Number(e.target.value) as ExportFps)}
                className="w-full bg-studio-surface border border-studio-border rounded-lg px-3 py-2 text-sm"
              >
                <option value={30}>30 FPS</option>
                <option value={60}>60 FPS</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Rendering Engine</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setEngineChoice('browser')}
                className={`p-3 rounded-xl border text-left transition ${
                  engineChoice === 'browser'
                    ? 'border-red-500 bg-red-500/10'
                    : 'border-studio-border bg-studio-surface'
                }`}
              >
                <div className="text-xs font-bold text-white">Browser Engine (Free)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">HTML5 Canvas + FFmpeg.wasm</div>
              </button>
              <button
                onClick={() => engineStatus.online && setEngineChoice('local')}
                disabled={!engineStatus.online}
                className={`p-3 rounded-xl border text-left transition disabled:opacity-45 ${
                  engineChoice === 'local'
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-studio-border bg-studio-surface'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-bold text-white">
                  <Server className="w-3.5 h-3.5" /> Local Remotion CLI
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {engineStatus.online ? 'Ready on localhost:4848' : 'Offline (start local-engine)'}
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs bg-studio-surface border border-studio-border rounded-lg px-3 py-2">
            <span className="text-slate-400">Estimated Output Size</span>
            <span className="font-mono font-semibold text-white">~{estimatedMb} MB ({project.aspectRatio})</span>
          </div>

          {progress && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 flex items-center gap-1.5">
                  {progress.phase === 'done' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : progress.phase === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                  ) : (
                    <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                  )}
                  {progress.message}
                </span>
                <span className="font-mono text-slate-400">{progress.percent}%</span>
              </div>
              <div className="w-full h-2 bg-studio-surface rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-purple-500 transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-xs text-red-200">
              {errorMsg} — You can retry or switch between Browser and Local Engine.
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            {voiceoverTrack?.objectUrl ? (
              <a
                href={voiceoverTrack.objectUrl}
                download={voiceoverTrack.name}
                className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-3 py-2 rounded-lg bg-studio-surface border border-studio-border"
              >
                <Music className="w-3.5 h-3.5" /> Voiceover Only
              </a>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  download={downloadName}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-bold"
                >
                  <Download className="w-4 h-4" /> Download {downloadName}
                </a>
              )}
              <button
                onClick={handleExport}
                disabled={progress?.phase === 'rendering' || progress?.phase === 'transcoding'}
                className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-bold"
              >
                {progress?.phase === 'rendering' || progress?.phase === 'transcoding' ? 'Rendering...' : 'Start Export'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

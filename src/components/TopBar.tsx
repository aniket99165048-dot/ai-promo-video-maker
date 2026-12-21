import React from 'react';
import {
  Copy,
  Download,
  FileJson,
  FolderOpen,
  Plus,
  Redo2,
  Save,
  Server,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { AspectRatio, ExportFps, LocalEngineStatus, PromoProject } from '../types/project';

interface TopBarProps {
  project: PromoProject;
  savedProjects: PromoProject[];
  engineStatus: LocalEngineStatus;
  canUndo: boolean;
  canRedo: boolean;
  lastSavedText: string;
  onRename: (name: string) => void;
  onChangeRatio: (r: AspectRatio) => void;
  onChangeFps: (fps: ExportFps) => void;
  onUndo: () => void;
  onRedo: () => void;
  onNewProject: () => void;
  onOpenProject: (id: string) => void;
  onSaveProject: () => void;
  onDuplicateProject: () => void;
  onDeleteProject: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onOpenExportModal: () => void;
  onRefreshEngine: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  project,
  savedProjects,
  engineStatus,
  canUndo,
  canRedo,
  lastSavedText,
  onRename,
  onChangeRatio,
  onChangeFps,
  onUndo,
  onRedo,
  onNewProject,
  onOpenProject,
  onSaveProject,
  onDuplicateProject,
  onDeleteProject,
  onExportJson,
  onImportJson,
  onOpenExportModal,
  onRefreshEngine,
}) => {
  return (
    <header className="h-14 bg-studio-panel border-b border-studio-border px-3 flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500 to-purple-600 flex items-center justify-center font-black text-sm shadow-lg shadow-red-500/20">
          PF
        </div>
        <input
          value={project.name}
          onChange={(e) => onRename(e.target.value)}
          className="bg-studio-surface border border-studio-border rounded-md px-2.5 py-1 text-sm font-semibold text-white w-48 focus:outline-none focus:border-red-500"
          title="Project Name"
        />
        <span className="hidden xl:inline text-[11px] text-slate-400">{lastSavedText}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <select
          value={project.id}
          onChange={(e) => onOpenProject(e.target.value)}
          className="bg-studio-surface border border-studio-border rounded-md px-2 py-1 text-xs text-slate-200 max-w-[140px]"
          title="Switch Saved Project"
        >
          {savedProjects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <button onClick={onNewProject} title="New Project" className="p-1.5 rounded hover:bg-studio-surface text-slate-300">
          <Plus className="w-4 h-4" />
        </button>
        <button onClick={onSaveProject} title="Save Project" className="p-1.5 rounded hover:bg-studio-surface text-slate-300">
          <Save className="w-4 h-4" />
        </button>
        <button onClick={onDuplicateProject} title="Duplicate Project" className="p-1.5 rounded hover:bg-studio-surface text-slate-300">
          <Copy className="w-4 h-4" />
        </button>
        <button onClick={onDeleteProject} title="Delete Project" className="p-1.5 rounded hover:bg-studio-surface text-slate-400 hover:text-red-400">
          <Trash2 className="w-4 h-4" />
        </button>

        <div className="h-5 w-px bg-studio-border mx-1" />

        <button onClick={onExportJson} title="Export Project JSON" className="p-1.5 rounded hover:bg-studio-surface text-slate-300">
          <FileJson className="w-4 h-4" />
        </button>
        <label title="Import Project JSON" className="p-1.5 rounded hover:bg-studio-surface text-slate-300 cursor-pointer">
          <Upload className="w-4 h-4" />
          <input
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onImportJson(e.target.files[0])}
          />
        </label>

        <div className="h-5 w-px bg-studio-border mx-1" />

        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
          className="p-1.5 rounded hover:bg-studio-surface disabled:opacity-30 text-slate-200"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
          className="p-1.5 rounded hover:bg-studio-surface disabled:opacity-30 text-slate-200"
        >
          <Redo2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <select
          value={project.aspectRatio}
          onChange={(e) => onChangeRatio(e.target.value as AspectRatio)}
          className="bg-studio-surface border border-studio-border rounded px-2 py-1 text-xs font-medium"
        >
          <option value="9:16">9:16 Vertical</option>
          <option value="16:9">16:9 Landscape</option>
          <option value="1:1">1:1 Square</option>
          <option value="4:5">4:5 Portrait</option>
        </select>

        <select
          value={project.fps}
          onChange={(e) => onChangeFps(Number(e.target.value) as ExportFps)}
          className="bg-studio-surface border border-studio-border rounded px-2 py-1 text-xs font-medium"
        >
          <option value={30}>30 FPS</option>
          <option value={60}>60 FPS</option>
        </select>

        <button
          onClick={onRefreshEngine}
          title={engineStatus.message || 'Check Local Processing Engine'}
          className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${
            engineStatus.online
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-studio-surface border-studio-border text-slate-400'
          }`}
        >
          <Server className="w-3.5 h-3.5" />
          <span>{engineStatus.online ? 'Local Engine ON' : 'Browser Mode'}</span>
        </button>

        <button
          onClick={onOpenExportModal}
          className="flex items-center gap-1.5 bg-red-600 hover:bg-red-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-lg shadow-red-600/25 transition"
        >
          <Download className="w-3.5 h-3.5" />
          Export MP4
        </button>
      </div>
    </header>
  );
};

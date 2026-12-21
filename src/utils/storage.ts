import { openDB, IDBPDatabase } from 'idb';
import { PromoProject } from '../types/project';

const DB_NAME = 'promoforge-studio-db';
const DB_VERSION = 1;

interface StudioDB {
  projects: {
    key: string;
    value: PromoProject;
  };
  assets: {
    key: string;
    value: {
      key: string;
      name: string;
      mimeType: string;
      blob: Blob;
      createdAt: number;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<StudioDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<StudioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveAssetBlob(file: File | Blob, name: string): Promise<{ key: string; objectUrl: string }> {
  const db = await getDb();
  const key = `asset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await db.put('assets', {
    key,
    name,
    mimeType: file.type || 'application/octet-stream',
    blob: file,
    createdAt: Date.now(),
  });
  const objectUrl = URL.createObjectURL(file);
  return { key, objectUrl };
}

export async function getAssetBlob(key: string): Promise<Blob | null> {
  const db = await getDb();
  const rec = await db.get('assets', key);
  return rec ? rec.blob : null;
}

export async function getAssetObjectUrl(key?: string): Promise<string | undefined> {
  if (!key) return undefined;
  const blob = await getAssetBlob(key);
  if (!blob) return undefined;
  return URL.createObjectURL(blob);
}

export async function saveProject(project: PromoProject): Promise<void> {
  const db = await getDb();
  const sanitized: PromoProject = {
    ...project,
    updatedAt: Date.now(),
    presenter: { ...project.presenter, objectUrl: undefined },
    audioTracks: project.audioTracks.map((t) => ({ ...t, objectUrl: undefined })),
    mediaLibrary: project.mediaLibrary.map((m) => ({ ...m, objectUrl: undefined })),
    scenes: project.scenes.map((s) => ({
      ...s,
      mediaObjectUrl: undefined,
      background: { ...s.background, customObjectUrl: undefined },
      overlays: s.overlays.map((o) => ({ ...o, logoObjectUrl: undefined })),
    })),
  };
  await db.put('projects', sanitized);
}

export async function hydrateProjectAssets(project: PromoProject): Promise<PromoProject> {
  const presenterUrl = await getAssetObjectUrl(project.presenter.assetKey);

  const audioTracks = await Promise.all(
    project.audioTracks.map(async (t) => ({
      ...t,
      objectUrl: await getAssetObjectUrl(t.assetKey),
    }))
  );

  const mediaLibrary = await Promise.all(
    project.mediaLibrary.map(async (m) => {
      const url = await getAssetObjectUrl(m.key);
      return { ...m, objectUrl: url, missing: !url };
    })
  );

  const scenes = await Promise.all(
    project.scenes.map(async (s) => ({
      ...s,
      mediaObjectUrl: await getAssetObjectUrl(s.mediaAssetKey),
      background: {
        ...s.background,
        customObjectUrl: await getAssetObjectUrl(s.background.customAssetKey),
      },
      overlays: await Promise.all(
        s.overlays.map(async (o) => ({
          ...o,
          logoObjectUrl: await getAssetObjectUrl(o.logoAssetKey),
        }))
      ),
    }))
  );

  return {
    ...project,
    presenter: { ...project.presenter, objectUrl: presenterUrl },
    audioTracks,
    mediaLibrary,
    scenes,
  };
}

export async function loadProject(id: string): Promise<PromoProject | null> {
  const db = await getDb();
  const project = await db.get('projects', id);
  if (!project) return null;
  return hydrateProjectAssets(project);
}

export async function listProjects(): Promise<PromoProject[]> {
  const db = await getDb();
  const all = await db.getAll('projects');
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('projects', id);
}

export function exportProjectJson(project: PromoProject): string {
  const clean = {
    ...project,
    presenter: { ...project.presenter, objectUrl: undefined },
    audioTracks: project.audioTracks.map((t) => ({ ...t, objectUrl: undefined })),
    mediaLibrary: project.mediaLibrary.map((m) => ({ ...m, objectUrl: undefined })),
    scenes: project.scenes.map((s) => ({
      ...s,
      mediaObjectUrl: undefined,
      background: { ...s.background, customObjectUrl: undefined },
    })),
  };
  return JSON.stringify(clean, null, 2);
}

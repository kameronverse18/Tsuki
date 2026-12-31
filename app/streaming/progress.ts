import AsyncStorage from "@react-native-async-storage/async-storage";

export type WatchProgress = {
  animeId: number;
  episodeNumber: number;
  position: number;
  duration: number;
  updatedAt: string;
};

const KEY = "tsuki.watch-progress.v1";

async function readAll(): Promise<Record<string, WatchProgress>> {
  try { return JSON.parse((await AsyncStorage.getItem(KEY)) || "{}"); }
  catch { return {}; }
}

export async function loadWatchProgress(animeId: number, episodeNumber: number): Promise<WatchProgress | null> {
  const all = await readAll();
  return all[`${animeId}:${episodeNumber}`] ?? null;
}

export async function saveWatchProgress(progress: WatchProgress): Promise<void> {
  if (!Number.isFinite(progress.position) || progress.position < 0) return;
  const all = await readAll();
  all[`${progress.animeId}:${progress.episodeNumber}`] = { ...progress, updatedAt: new Date().toISOString() };
  await AsyncStorage.setItem(KEY, JSON.stringify(all));
}

export async function getWatchProgress(): Promise<WatchProgress[]> {
  const all = await readAll();
  return Object.values(all).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function clearWatchProgress(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
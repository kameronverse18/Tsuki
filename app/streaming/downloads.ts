import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import type { PlaybackSource } from "./types";

const STORAGE_KEY = "tsuki.offline-downloads.v1";
const DIRECTORY = (FileSystem.documentDirectory ?? "") + "tsuki-downloads/";

export type DownloadStatus = "downloading" | "complete" | "failed";

export type OfflineDownload = {
  id: string;
  animeId: number;
  animeTitle: string;
  episodeNumber: number;
  providerId: string;
  providerName: string;
  uri: string;
  status: DownloadStatus;
  bytesWritten: number;
  totalBytes: number;
  createdAt: string;
  error?: string;
};

type Progress = { totalBytesWritten: number; totalBytesExpectedToWrite: number };
const activeTasks = new Map<string, FileSystem.DownloadResumable>();

function makeId(animeId: number, episodeNumber: number) {
  return `${animeId}-${episodeNumber}`;
}

async function readAll(): Promise<OfflineDownload[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const items = JSON.parse(raw) as OfflineDownload[];
    return items.map((item) => item.status === "downloading"
      ? { ...item, status: "failed", error: "Download interrupted. Start it again." }
      : item);
  } catch {
    return [];
  }
}

async function writeAll(items: OfflineDownload[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export async function listOfflineDownloads(): Promise<OfflineDownload[]> {
  const items = await readAll();
  return items.filter((item) => item.status === "complete" && item.uri.startsWith("file://"));
}

export async function downloadEpisode(input: {
  animeId: number;
  animeTitle: string;
  episodeNumber: number;
  source: PlaybackSource;
}): Promise<OfflineDownload> {
  const { animeId, animeTitle, episodeNumber, source } = input;
  if (!source.offlineAllowed) {
    throw new Error("This provider has not permitted offline downloads for this stream.");
  }
  if (source.format !== "video/mp4") {
    throw new Error("This stream is HLS or DASH. Offline downloads require a provider-approved downloadable MP4 file.");
  }
  if (source.expiresAt && Date.parse(source.expiresAt) <= Date.now()) {
    throw new Error("This download link has expired. Resolve the episode again.");
  }
  if (!FileSystem.documentDirectory) throw new Error("Private app storage is unavailable.");

  const id = makeId(animeId, episodeNumber);
  const existing = await readAll();
  if (existing.some((item) => item.id === id && item.status === "complete")) {
    throw new Error("This episode is already downloaded.");
  }

  await FileSystem.makeDirectoryAsync(DIRECTORY, { intermediates: true });
  const safeTitle = animeTitle.replace(/[^a-z0-9-_ ]/gi, "").trim().replace(/\s+/g, "-").slice(0, 48) || "anime";
  const uri = DIRECTORY + safeTitle + "-episode-" + episodeNumber + ".mp4";
  const record: OfflineDownload = {
    id, animeId, animeTitle, episodeNumber, providerId: source.providerId,
    providerName: source.providerName, uri, status: "downloading",
    bytesWritten: 0, totalBytes: 0, createdAt: new Date().toISOString(),
  };
  await writeAll([...existing.filter((item) => item.id !== id), record]);

  const task = FileSystem.createDownloadResumable(source.url, uri, {}, (progress: Progress) => {
    void readAll().then((items) => writeAll(items.map((item) => item.id === id
      ? { ...item, bytesWritten: progress.totalBytesWritten, totalBytes: progress.totalBytesExpectedToWrite }
      : item))).catch(() => undefined);
  });
  activeTasks.set(id, task);
  try {
    const result = await task.downloadAsync();
    if (!result?.uri) throw new Error("The provider did not return a downloaded file.");
    const info = await FileSystem.getInfoAsync(result.uri);
    if (!info.exists || info.size === 0) throw new Error("The downloaded file is empty or unavailable.");
    const complete = { ...record, uri: result.uri, status: "complete" as const, bytesWritten: info.size, totalBytes: info.size };
    const latest = await readAll();
    await writeAll(latest.map((item) => item.id === id ? complete : item));
    return complete;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Download failed.";
    const latest = await readAll();
    await writeAll(latest.map((item) => item.id === id ? { ...record, status: "failed", error: message } : item));
    throw error;
  } finally {
    activeTasks.delete(id);
  }
}

export async function removeOfflineDownload(id: string): Promise<void> {
  const task = activeTasks.get(id);
  if (task) {
    try { await task.cancelAsync(); } catch { /* task may already have finished */ }
    activeTasks.delete(id);
  }
  const items = await readAll();
  const item = items.find((entry) => entry.id === id);
  if (item?.uri.startsWith("file://")) {
    const info = await FileSystem.getInfoAsync(item.uri);
    if (info.exists) await FileSystem.deleteAsync(item.uri, { idempotent: true });
  }
  await writeAll(items.filter((entry) => entry.id !== id));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "Size unavailable";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

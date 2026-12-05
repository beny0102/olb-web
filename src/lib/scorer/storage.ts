/**
 * Storage pressure is the one failure the scorer cannot recover from after
 * the fact. Ask the browser to keep the origin's data and surface the
 * estimate so the scorer can remind the user to export.
 */
export interface StorageState {
  supported: boolean;
  persisted: boolean;
  usage: number;
  quota: number;
  /** The origin is close to the quota and should export before adding more. */
  low: boolean;
}

let request: Promise<StorageState> | null = null;

export function storageState(
  storage: StorageManager | undefined = typeof navigator === "undefined"
    ? undefined
    : navigator.storage,
): Promise<StorageState> {
  return readStorage(storage);
}

async function readStorage(
  storage: StorageManager | undefined,
): Promise<StorageState> {
  if (!storage) {
    return { supported: false, persisted: false, usage: 0, quota: 0, low: false };
  }

  let persisted = false;
  if (typeof storage.persisted === "function") {
    persisted = await storage.persisted().catch(() => false);
  }
  if (!persisted && typeof storage.persist === "function") {
    persisted = await storage.persist().catch(() => false);
  }

  let usage = 0;
  let quota = 0;
  if (typeof storage.estimate === "function") {
    const estimate = await storage.estimate().catch(() => null);
    usage = estimate?.usage ?? 0;
    quota = estimate?.quota ?? 0;
  }

  return {
    supported: true,
    persisted,
    usage,
    quota,
    low: quota > 0 && usage / quota >= 0.8,
  };
}

/**
 * Asks once per page session, when the scorer opens a game. Unsupported or
 * denied persistence is a warning, never a blocker: scoring stays local.
 */
export function requestPersistentStorage(
  storage: StorageManager | undefined = typeof navigator === "undefined"
    ? undefined
    : navigator.storage,
): Promise<StorageState> {
  request ??= readStorage(storage);
  return request;
}

/** Tests reset the module latch. */
export function resetStorageRequest(): void {
  request = null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (mb < 1024) return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
}

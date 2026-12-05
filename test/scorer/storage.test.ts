import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatBytes,
  requestPersistentStorage,
  resetStorageRequest,
  storageState,
} from "../../src/lib/scorer/storage";

function manager(overrides: Partial<StorageManager> = {}): StorageManager {
  return {
    persisted: vi.fn(async () => false),
    persist: vi.fn(async () => true),
    estimate: vi.fn(async () => ({ usage: 1_000, quota: 10_000 })),
    ...overrides,
  } as unknown as StorageManager;
}

beforeEach(() => {
  resetStorageRequest();
});

describe("storageState", () => {
  it("reports unsupported storage without throwing", async () => {
    await expect(storageState(undefined)).resolves.toEqual({
      supported: false,
      persisted: false,
      usage: 0,
      quota: 0,
      low: false,
    });
  });

  it("asks for persistence and reports the estimate", async () => {
    const storage = manager();

    await expect(storageState(storage)).resolves.toEqual({
      supported: true,
      persisted: true,
      usage: 1_000,
      quota: 10_000,
      low: false,
    });
    expect(storage.persist).toHaveBeenCalledTimes(1);
  });

  it("warns when persistence was denied or the quota is low", async () => {
    const storage = manager({
      persisted: vi.fn(async () => false),
      persist: vi.fn(async () => false),
      estimate: vi.fn(async () => ({ usage: 9_000, quota: 10_000 })),
    });

    await expect(storageState(storage)).resolves.toMatchObject({
      persisted: false,
      low: true,
    });
  });

  it("asks the browser only once per page session", async () => {
    const storage = manager();
    const first = await requestPersistentStorage(storage);
    const second = await requestPersistentStorage(manager());

    expect(second).toEqual(first);
    expect(storage.persist).toHaveBeenCalledTimes(1);
  });
});

describe("formatBytes", () => {
  it("formats kilobytes, megabytes and gigabytes", () => {
    expect(formatBytes(0)).toBe("0 MB");
    expect(formatBytes(2_048)).toBe("2 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
    expect(formatBytes(2 * 1024 * 1024 * 1024)).toBe("2.0 GB");
  });
});

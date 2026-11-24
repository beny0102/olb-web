import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MESSAGES } from "../src/lib/i18n";

const ROOT = join(process.cwd(), "src");
const MESSAGE_ROOT = join(ROOT, "lib", "i18n", "messages");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => !path.startsWith(MESSAGE_ROOT));
}

function literalKeys(source: string): string[] {
  const keys: string[] = [];
  const patterns = [
    /\bt\(\s*["']([^"']+)["']/g,
    /\bt\?\.\(\s*["']([^"']+)["']/g,
    /\blocalized\(\s*\w+\s*,\s*["']([^"']+)["']/g,
    /\bpluralKey\(\s*["']([^"']+)["']/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) keys.push(match[1]!);
  }
  return keys;
}

describe("i18n usage", () => {
  it("does not reference a literal key missing from the catalogs", () => {
    const missing: string[] = [];
    for (const path of sourceFiles(ROOT)) {
      for (const key of literalKeys(readFileSync(path, "utf8"))) {
        const plural = (suffix: string) =>
          `${key}${suffix}` in MESSAGES.es && `${key}${suffix}` in MESSAGES.en;
        if (
          (!(key in MESSAGES.es) || !(key in MESSAGES.en)) &&
          !(plural(".one") && plural(".other"))
        ) {
          missing.push(`${path.replace(`${process.cwd()}/`, "")}: ${key}`);
        }
      }
    }
    expect([...new Set(missing)].sort()).toEqual([]);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AdminApiError,
  listOrganizations,
  listSeasons,
} from "@/lib/admin-api";
import type { AdminOrganization } from "@/lib/admin";
import type { LeagueSeason } from "@/lib/types";

const PAGE_SIZE = 500;

function page<T>(items: T[], total?: number): Response {
  return new Response(JSON.stringify(items), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      ...(total === undefined ? {} : { "X-Total-Count": String(total) }),
    },
  });
}

function organization(index: number): AdminOrganization {
  return { id: `org-${index}`, name: `Org ${index}`, slug: `org-${index}` } as AdminOrganization;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin catalog pagination", () => {
  it("pages through organizations instead of stopping at the first page", async () => {
    const offsets: Array<string | null> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input));
        const offset = url.searchParams.get("offset");
        offsets.push(offset);
        return offset === "0"
          ? page(
              Array.from({ length: PAGE_SIZE }, (_, i) => organization(i)),
              PAGE_SIZE + 1,
            )
          : page([organization(PAGE_SIZE)], PAGE_SIZE + 1);
      }),
    );

    const rows = await listOrganizations();

    expect(rows).toHaveLength(PAGE_SIZE + 1);
    expect(offsets).toEqual(["0", String(PAGE_SIZE)]);
  });

  it("keeps the filter while adding limit and offset", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        urls.push(String(input));
        return page([] as LeagueSeason[]);
      }),
    );

    await expect(listSeasons("org 1/2")).resolves.toEqual([]);
    const url = new URL(urls[0]!);
    expect(url.pathname).toBe("/seasons");
    expect(url.searchParams.get("organizationId")).toBe("org 1/2");
    expect(url.searchParams.get("limit")).toBe(String(PAGE_SIZE));
    expect(url.searchParams.get("offset")).toBe("0");
  });

  it("rejects a page that is not a list", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => page({ rows: [] } as unknown as AdminOrganization[])),
    );

    await expect(listOrganizations()).rejects.toMatchObject({
      status: 502,
    });
    await expect(listOrganizations()).rejects.toBeInstanceOf(AdminApiError);
  });
});

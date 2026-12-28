import { describe, expect, test } from "bun:test";
import {
  createGeoBlockedResponse,
  getRequestCountry,
  isCountryBlocked,
  isGeoExemptPath,
} from "../src/lib/geo-block";

function makeRequest(path: string, headers: Record<string, string> = {}): Request {
  return new Request(`https://bzgfantasy.app${path}`, { headers });
}

describe("geo-block", () => {
  test("allows requests from Spain", () => {
    expect(isCountryBlocked(makeRequest("/", { "cf-ipcountry": "ES" }))).toBe(false);
    expect(isCountryBlocked(makeRequest("/rankings", { "cf-ipcountry": "es" }))).toBe(false);
  });

  test("blocks requests from outside Spain", () => {
    for (const country of ["CN", "SG", "US", "GB", "NL", "XX", "T1"]) {
      expect(isCountryBlocked(makeRequest("/", { "cf-ipcountry": country }))).toBe(true);
      expect(isCountryBlocked(makeRequest("/rankings", { "cf-ipcountry": country }))).toBe(true);
      expect(isCountryBlocked(makeRequest("/admin", { "cf-ipcountry": country }))).toBe(true);
    }
  });

  test("allows requests without a country header (local dev)", () => {
    expect(getRequestCountry(makeRequest("/"))).toBeNull();
    expect(isCountryBlocked(makeRequest("/"))).toBe(false);
  });

  test("reads Cloudflare request.cf.country fallback", () => {
    const reqEs = makeRequest("/") as Request & { cf?: { country?: string } };
    reqEs.cf = { country: "ES" };
    expect(isCountryBlocked(reqEs)).toBe(false);

    const reqCn = makeRequest("/") as Request & { cf?: { country?: string } };
    reqCn.cf = { country: "CN" };
    expect(isCountryBlocked(reqCn)).toBe(true);
  });

  test("exempts cron hook endpoints from country blocking", () => {
    expect(isGeoExemptPath("/api/public/hooks/sync-matches")).toBe(true);
    expect(
      isCountryBlocked(makeRequest("/api/public/hooks/sync-matches", { "cf-ipcountry": "US" })),
    ).toBe(false);
    expect(
      isCountryBlocked(makeRequest("/api/public/hooks/sync-matches", { "cf-ipcountry": "IE" })),
    ).toBe(false);
  });

  test("returns bilingual 403 HTML for pages and 403 JSON for API/serverFn", async () => {
    const htmlRes = createGeoBlockedResponse(
      makeRequest("/", { "cf-ipcountry": "US", accept: "text/html" }),
    );
    expect(htmlRes.status).toBe(403);
    expect(htmlRes.headers.get("content-type")).toContain("text/html");
    const html = await htmlRes.text();
    expect(html).toContain("Sarbidea mugatuta");
    expect(html).toContain("Acceso restringido");
    expect(html).toContain('translate="no">BZG Fantasy<');

    const apiRes = createGeoBlockedResponse(
      makeRequest("/_serverFn/test", { "cf-ipcountry": "CN" }),
    );
    expect(apiRes.status).toBe(403);
    expect(apiRes.headers.get("content-type")).toContain("application/json");
  });
});
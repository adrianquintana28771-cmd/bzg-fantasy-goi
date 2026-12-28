/** Presentation only: never use these substitutions in saved data or sorting. */
export const ADRIAN_PLAYER_ID = "412daa77-e940-4084-a27c-7cb0b3e74c2d";
export const ADRIAN_PLAYER_NAME = "Adrian Quintana Rodas";
export const INOCENTES_DAY_START = Date.parse("2026-12-28T00:00:00+01:00");
export const INOCENTES_START = Date.parse("2026-12-28T08:00:00+01:00");
export const INOCENTES_END = Date.parse("2026-12-29T00:00:00+01:00");
export type InocentesChange = { id: string; field: "name" | "photo" };

export function isInocentesDay(now: number) {
  return now >= INOCENTES_DAY_START && now < INOCENTES_END;
}

// Seeded by event + identity, not browser randomness: identical for every visitor.
function orderHash(value: string) {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export function inocentesSchedule(ids: readonly string[]): InocentesChange[] {
  return [...new Set(ids)].filter(id => id !== ADRIAN_PLAYER_ID).flatMap(id =>
    (["name", "photo"] as const).map(field => ({ id, field })),
  ).sort((a, b) => {
    const keyA = `inocentes-2026:${a.id}:${a.field}`;
    const keyB = `inocentes-2026:${b.id}:${b.field}`;
    return orderHash(keyA) - orderHash(keyB) || keyA.localeCompare(keyB);
  });
}

export function inocentesChanges(schedule: readonly InocentesChange[], now: number) {
  if (now < INOCENTES_START || now >= INOCENTES_END) return [];
  // First change at 08:00, next one at 08:03; missed intervals catch up on arrival.
  return schedule.slice(0, Math.floor((now - INOCENTES_START) / 180_000) + 1);
}

export function presentationName(original: string, changed: boolean) {
  return changed ? ADRIAN_PLAYER_NAME : original;
}

export function presentationPhotoId(original: string, changed: boolean) {
  return changed ? ADRIAN_PLAYER_ID : original;
}

export function isInocentesAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function isInocentesExcludedPath(pathname: string) {
  return isInocentesAdminPath(pathname) || pathname === "/desempeno-equipo" || pathname.startsWith("/desempeno-equipo/");
}
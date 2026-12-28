import { describe, expect, it } from "bun:test";
import { ADRIAN_PLAYER_ID, ADRIAN_PLAYER_NAME, INOCENTES_START, INOCENTES_END, inocentesSchedule, inocentesChanges, isInocentesDay, presentationName, presentationPhotoId, isInocentesAdminPath, isInocentesExcludedPath } from "../src/lib/inocentes";

const ids = Array.from({ length: 107 }, (_, i) => `club-player-${i}`);
const schedule = inocentesSchedule([...ids, ADRIAN_PLAYER_ID]);

describe("inocentada: one presentation change every three Madrid minutes", () => {
  it("starts at 08:00 Madrid on 28 December, not at midnight or before", () => {
    expect(INOCENTES_START).toBe(Date.parse("2026-12-28T07:00:00Z"));
    for (const iso of ["2026-12-27T22:59:59Z", "2026-12-27T23:00:00Z", "2026-12-28T06:59:59Z"]) {
      expect(inocentesChanges(schedule, Date.parse(iso))).toEqual([]);
    }
    expect(inocentesChanges(schedule, INOCENTES_START)).toEqual(schedule.slice(0, 1));
  });
  it("adds exactly one field every three minutes, accumulates changes and catches up", () => {
    for (let interval = 0; interval < 214; interval++) {
      const before = inocentesChanges(schedule, INOCENTES_START + interval * 180_000);
      expect(before).toHaveLength(interval + 1);
      expect(inocentesChanges(schedule, INOCENTES_START + interval * 180_000 + 179_999)).toEqual(before);
      if (interval > 0) expect(before.slice(0, -1)).toEqual(inocentesChanges(schedule, INOCENTES_START + (interval - 1) * 180_000));
    }
  });
  it("completes all 214 changes at 18:39 Madrid", () => {
    const completion = Date.parse("2026-12-28T18:39:00+01:00");
    expect(inocentesChanges(schedule, completion - 1)).toHaveLength(213);
    expect(inocentesChanges(schedule, completion)).toHaveLength(214);
  });
  it("changes BOTH fields for every person in separate minutes, using only the player reference", () => {
    expect(schedule).toHaveLength(214);
    for (const id of ids) {
      const actions = schedule.filter(c => c.id === id);
      expect(actions.map(c => c.field).sort()).toEqual(["name", "photo"]);
      expect(schedule.findIndex(c => c.id === id && c.field === "name")).not.toBe(schedule.findIndex(c => c.id === id && c.field === "photo"));
    }
    expect(schedule.some(c => c.id === ADRIAN_PLAYER_ID)).toBe(false);
    const coachId = "b6eed3e5-e50f-413f-aa1e-4268a2b2a66c";
    expect(inocentesSchedule([coachId])).toHaveLength(2);
    expect(presentationPhotoId(coachId, true)).toBe(ADRIAN_PLAYER_ID);
    expect(presentationName("Nombre original", true)).toBe(ADRIAN_PLAYER_NAME);
  });
  it("uses the same randomised order on every visit regardless of input order and duplicates", () => {
    expect(inocentesSchedule([...ids].reverse())).toEqual(schedule);
    expect(inocentesSchedule([...ids, ...ids])).toEqual(schedule);
    expect(schedule.slice(0, 8).map(c => `${c.id}:${c.field}`)).not.toEqual(ids.slice(0, 4).flatMap(id => [`${id}:name`, `${id}:photo`]));
  });
  it("restores original names and photos at 29 December 00:00 Madrid", () => {
    expect(INOCENTES_END).toBe(Date.parse("2026-12-28T23:00:00Z"));
    expect(inocentesChanges(schedule, INOCENTES_END - 1)).toHaveLength(214);
    expect(inocentesChanges(schedule, INOCENTES_END)).toEqual([]);
    expect(inocentesChanges(schedule, Date.parse("2027-12-28T12:00:00Z"))).toEqual([]);
    expect(presentationName("Original", false)).toBe("Original");
    expect(presentationPhotoId("club-player-7", false)).toBe("club-player-7");
  });
  it("hides hats for all of 28 December only, not just after 08:00", () => {
    expect(isInocentesDay(Date.parse("2026-12-27T22:59:59Z"))).toBe(false);
    expect(isInocentesDay(Date.parse("2026-12-27T23:00:00Z"))).toBe(true);
    expect(isInocentesDay(INOCENTES_START - 1)).toBe(true);
    expect(isInocentesDay(INOCENTES_END - 1)).toBe(true);
    expect(isInocentesDay(INOCENTES_END)).toBe(false);
  });
  it("does not disguise Desempeño pages", () => {
    expect(isInocentesExcludedPath("/desempeno-equipo")).toBe(true);
    expect(isInocentesExcludedPath("/desempeno-equipo/")).toBe(true);
    expect(isInocentesExcludedPath("/admin/desempeno")).toBe(true);
    expect(isInocentesExcludedPath("/rankings")).toBe(false);
  });
  it("does not disguise admin pages or change original data", () => {
    expect(isInocentesAdminPath("/admin")).toBe(true);
    expect(isInocentesAdminPath("/admin/fotos")).toBe(true);
    expect(isInocentesAdminPath("/plantilla")).toBe(false);
    const row = { id: "club-player-7", nombre: "Original", puntos: 31, posicion: "portero" };
    const before = structuredClone(row);
    presentationName(row.nombre, true);
    presentationPhotoId(row.id, true);
    expect(row).toEqual(before);
  });
});
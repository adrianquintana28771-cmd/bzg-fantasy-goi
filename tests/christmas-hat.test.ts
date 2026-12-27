import { describe, expect, it } from "bun:test";
import { isChristmasTime } from "../src/components/christmas-hat";

// Madrid is UTC+1 in December and January, so these instants are the exact
// boundaries the user asked for: 24 dic 00:00 -> 6 ene 24:00, hora de Madrid.
const at = (iso: string) => new Date(iso);

describe("christmas hat window", () => {
  it("hides hats all of 28 December 2026 and restores them at 29 December midnight Madrid", () => {
    expect(isChristmasTime(at("2026-12-27T22:59:59Z"))).toBe(true);
    expect(isChristmasTime(at("2026-12-27T23:00:00Z"))).toBe(false);
    expect(isChristmasTime(at("2026-12-28T06:59:59Z"))).toBe(false);
    expect(isChristmasTime(at("2026-12-28T22:59:59Z"))).toBe(false);
    expect(isChristmasTime(at("2026-12-28T23:00:00Z"))).toBe(true);
    expect(isChristmasTime(at("2027-12-28T12:00:00Z"))).toBe(true);
  });
  it("is off until 24 dic 00:00 Madrid", () => {
    expect(isChristmasTime(at("2026-12-23T22:59:00Z"))).toBe(false); // 23 dic 23:59
  });
  it("turns on exactly at 24 dic 00:00 Madrid", () => {
    expect(isChristmasTime(at("2026-12-23T23:00:00Z"))).toBe(true); // 24 dic 00:00
  });
  it("stays on through 6 ene 23:59 Madrid", () => {
    expect(isChristmasTime(at("2027-01-06T22:59:00Z"))).toBe(true); // 6 ene 23:59
  });
  it("turns off at 7 ene 00:00 Madrid", () => {
    expect(isChristmasTime(at("2027-01-06T23:00:00Z"))).toBe(false); // 7 ene 00:00
  });
  it("is off outside the period", () => {
    for (const iso of ["2026-06-15T12:00:00Z", "2026-12-10T12:00:00Z", "2027-02-01T12:00:00Z"]) {
      expect(isChristmasTime(at(iso))).toBe(false);
    }
  });
});

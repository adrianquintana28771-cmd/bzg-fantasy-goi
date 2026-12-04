import { describe, expect, it } from "bun:test";
import { esPartidoRepetido } from "../src/lib/match-sync.server";

// Datos reales de la federación: la fase nueva (id=3662) copia dos partidos que el
// Cadete femenino GORRI ya jugó en la fase anterior (id=3654).
const faseA = [
  { rival: "URDULIZ BERANGO ESKUBALOIA", es_local: false, goles_favor: 35, goles_contra: 37 }, // J4, 18/10
  { rival: "URDULIZ BERANGO ESKUBALOIA", es_local: true, goles_favor: 32, goles_contra: 20 }, // J9, 22/11
];

describe("partidos repetidos en el cambio de fase", () => {
  it("no repite el Urduliz del 8/12 (37-35 fuera, copiado del 18/10)", () => {
    expect(esPartidoRepetido(faseA, "URDULIZ BERANGO ESKUBALOIA", false, 37, 35)).toBe(true);
  });

  it("no repite el Urduliz del 6/12 (32-20 en casa, copiado del 22/11)", () => {
    expect(esPartidoRepetido(faseA, "URDULIZ BERANGO ESKUBALOIA", true, 32, 20)).toBe(true);
  });

  it("deja un partido nuevo contra el mismo rival con otro marcador", () => {
    expect(esPartidoRepetido(faseA, "URDULIZ BERANGO ESKUBALOIA", false, 31, 25)).toBe(false);
  });

  it("deja un partido nuevo contra un rival distinto", () => {
    expect(esPartidoRepetido(faseA, "ERROTABARRI CADETE URDINA", false, 13, 20)).toBe(false);
  });

  it("deja un partido aún sin jugar", () => {
    expect(esPartidoRepetido(faseA, "URDULIZ BERANGO ESKUBALOIA", true, null, null)).toBe(false);
  });
});

import { numerarFase } from "../src/lib/match-sync.server";
describe("numerarFase", () => {
  it("los partidos copiados no consumen jornada", () => {
    const previas = [{ rival: "URDULIZ", es_local: false, goles_favor: 37, goles_contra: 35 }] as never;
    const p = (rival: string, local: boolean, gl: number | null, gv: number | null) => ({ raw: { gl, gv }, local, rival });
    expect(numerarFase([p("URDULIZ", false, 35, 37), p("ERROTABARRI", false, null, null), p("LAUDIO", true, null, null)], previas, 10)).toEqual([null, 11, 12]);
  });
});

import { expect, test } from "bun:test";
import { bannerDisponible, bannerFiles, logroDesbloqueado } from "../src/lib/logros";

test("a logro is unlocked only once its progress reaches the goal", () => {
  expect(logroDesbloqueado({ id: "jornadas_5", progreso: 4, meta: 5 })).toBe(false);
  expect(logroDesbloqueado({ id: "jornadas_5", progreso: 5, meta: 5 })).toBe(true);
  expect(logroDesbloqueado(undefined)).toBe(false);
});

test("a banner can be chosen only when the logro is unlocked and its image is uploaded", () => {
  const progreso = [
    { id: "primera_alineacion", progreso: 1, meta: 1 },
    { id: "misiones_10", progreso: 3, meta: 10 },
    { id: "legendaria", progreso: 1, meta: 1 },
  ];
  const imagenes = { primera_alineacion: "a.webp", misiones_10: "b.webp" };
  expect(bannerDisponible("primera_alineacion", progreso, imagenes)).toBe(true);
  expect(bannerDisponible("misiones_10", progreso, imagenes)).toBe(false);
  expect(bannerDisponible("legendaria", progreso, imagenes)).toBe(false);
});

test("banner files prefer WebP and ignore files that are not a logro", () => {
  expect(bannerFiles(["legendaria.png", "legendaria.webp", "otro.png", "cartas_50.jpg", "notas.txt"])).toEqual({
    legendaria: "legendaria.webp",
    cartas_50: "cartas_50.jpg",
  });
});

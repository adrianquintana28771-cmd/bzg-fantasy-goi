import { expect, test } from "bun:test";
import { bannerDisponible, bannerFiles, logroDesbloqueado } from "../src/lib/logros";

test("a logro once earned stays unlocked even if its progress later drops below the goal", () => {
  expect(logroDesbloqueado({ id: "equipo_senior_m", progreso: 15, meta: 16, conseguido: true })).toBe(true);
  expect(logroDesbloqueado({ id: "fiel_1", progreso: 4, meta: 5, conseguido: false })).toBe(false);
  expect(logroDesbloqueado(undefined)).toBe(false);
});

test("a banner can be chosen only when the logro is earned and its image is uploaded", () => {
  const progreso = [
    { id: "debut", progreso: 1, meta: 1, conseguido: true },
    { id: "fiel_2", progreso: 3, meta: 10, conseguido: false },
    { id: "cantera", progreso: 3, meta: 3, conseguido: true },
  ];
  const imagenes = { debut: "a.webp", fiel_2: "b.webp" };
  expect(bannerDisponible("debut", progreso, imagenes)).toBe(true);
  expect(bannerDisponible("fiel_2", progreso, imagenes)).toBe(false);
  expect(bannerDisponible("cantera", progreso, imagenes)).toBe(false);
});

test("banner files prefer WebP, accept logros added later and ignore files that are not images", () => {
  expect(bannerFiles(["debut.png", "debut.webp", "l_ab12cd34ef.png", "top_1.jpg", "notas.txt", "Otro banner.png"])).toEqual({
    debut: "debut.webp",
    l_ab12cd34ef: "l_ab12cd34ef.png",
    top_1: "top_1.jpg",
  });
});

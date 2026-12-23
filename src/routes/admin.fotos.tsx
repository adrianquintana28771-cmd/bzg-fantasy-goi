import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload, Trash2, Download, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BackButton } from "@/components/back-button";
import { AdminGuard } from "@/components/admin-guard";
import { useAuth } from "@/lib/auth-context";
import { useT } from "@/lib/i18n";
import {
  CARD_BUCKET,
  FILE_OF,
  RAREZAS,
  TEMPLATE_PATH,
  TEMPLATE_RAREZAS,
  useCardImages,
  imageFormat,
  preferredImageFile,
  type Rareza,
} from "@/lib/card-images";
import { fetchAllRows } from "@/lib/club-data";
import { BANNER_FOLDER, LOGROS, useBannerImages } from "@/lib/logros";

export const Route = createFileRoute("/admin/fotos")({
  head: () => ({
    meta: [
      { title: "Gestión de fotografías · BZG Fantasy" },
      { name: "description", content: "Importa y gestiona las fotos de las fichas de jugadores/as." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Gestión de fotografías · BZG Fantasy" },
      { property: "og:description", content: "Importa y gestiona las fotos de las fichas de jugadores/as." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AdminGuard>
      <Fotos />
    </AdminGuard>
  ),
});

type Person = { id: string; nombre: string; apellido1: string | null; apellido2: string | null; alias: string | null; es_entrenador: boolean; activo: boolean; equipos: string };
type Entry = { folder: string; files: Partial<Record<Rareza, File>>; candidates: string[]; chosen: string | null };

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
const fullName = (p: Person) => [p.nombre, p.apellido1, p.apellido2].filter(Boolean).join(" ");

function Fotos() {
  const t = useT();
  const { canManageAll } = useAuth();
  const qc = useQueryClient();
  const ci = useCardImages();
  const banners = useBannerImages();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [templates, setTemplates] = useState<Partial<Record<Rareza, File>>>({});
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [report, setReport] = useState<string[] | null>(null);
  const [filter, setFilter] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);

  const people = useQuery({
    queryKey: ["fotos-personas"],
    queryFn: async () => {
      const [pl, lk, tm] = await Promise.all([
        fetchAllRows((from, to) =>
          supabase.from("club_players").select("id,nombre,apellido1,apellido2,alias,es_entrenador,activo").order("nombre").range(from, to),
        ).then((data) => ({ data, error: null })),
        fetchAllRows((from, to) =>
          supabase.from("club_player_teams").select("player_id,team_id").range(from, to),
        ).then((data) => ({ data, error: null })),
        supabase.from("club_teams").select("id,nombre"),
      ]);
      for (const r of [pl, lk, tm]) if (r.error) throw r.error;
      const tn = new Map((tm.data ?? []).map((x) => [x.id, x.nombre]));
      return (pl.data ?? []).map((p) => ({
        ...p,
        equipos: (lk.data ?? []).filter((l) => l.player_id === p.id).map((l) => tn.get(l.team_id)).filter(Boolean).join(", "),
      })) as Person[];
    },
  });
  const byId = useMemo(() => new Map((people.data ?? []).map((p) => [p.id, p])), [people.data]);

  const match = (folder: string): string[] => {
    const f = norm(folder);
    const ps = people.data ?? [];
    const keys = (p: Person) =>
      [fullName(p), [p.nombre, p.apellido1].filter(Boolean).join(" "), p.alias ?? ""].filter(Boolean).map(norm);
    const exact = ps.filter((p) => keys(p).includes(f));
    if (exact.length) return exact.map((p) => p.id);
    const words = f.split(" ");
    return ps.filter((p) => words.every((w) => norm(fullName(p)).split(" ").includes(w))).map((p) => p.id);
  };

  const onPick = (list: FileList | null) => {
    if (!list) return;
    setReport(null);
    setPicked(list.length);
    const map = new Map<string, Entry>();
    const tpl: Partial<Record<Rareza, File>> = {};
    const IMG = /\.(webp|png|jpe?g|avif)$/i;
    // Nombre de archivo normalizado: sin tildes, mayúsculas ni extensión (común/Comun/rara/legendaria…)
    const key = (n: string) => norm(n.replace(/\.[^.]+$/, "")).replace(/ /g, "_");
    const RZ: Record<string, Rareza> = { comun: "normal", normal: "normal", raro: "raro", rara: "raro", legendario: "legendario", legendaria: "legendario" };
    const TPL: Record<string, Rareza> = { ficha_comun: "normal", ficha_raro: "raro", ficha_rara: "raro", ficha_legendario: "legendario", ficha_legendaria: "legendario", ficha_legacy: "legacy" };
    for (const file of Array.from(list)) {
      if (!IMG.test(file.name)) continue;
      const parts = (file.webkitRelativePath || file.name).split("/");
      const base = key(file.name);
      if (TPL[base]) {
        tpl[TPL[base]] = preferredImageFile(tpl[TPL[base]], file);
      } else if (RZ[base] && parts.length >= 2) {
        // La carpeta de la persona es la carpeta que contiene la foto
        const folder = parts[parts.length - 2];
        if (["jugadores", "plantillas", "fotos_jugadores"].includes(norm(folder))) continue;
        const e = map.get(folder) ?? { folder, files: {}, candidates: [], chosen: null };
        e.files[RZ[base]] = preferredImageFile(e.files[RZ[base]], file);
        map.set(folder, e);
      }
    }
    const list2 = [...map.values()].map((e) => {
      const c = match(e.folder);
      return { ...e, candidates: c, chosen: c.length === 1 ? c[0] : null };
    });
    setTemplates(tpl);
    setEntries(list2.sort((a, b) => a.folder.localeCompare(b.folder)));
  };

  const existing = (pid: string | null, rz: Rareza) => (pid ? ci.data?.paths[pid]?.[rz] : undefined);
  const replacements = entries.flatMap((e) =>
    RAREZAS.filter((rz) => e.files[rz] && existing(e.chosen, rz)).map((rz) => `${fullName(byId.get(e.chosen!)!)} · ${FILE_OF[rz]}`),
  );
  const canConfirm = Object.keys(templates).length > 0 || entries.some((e) => e.chosen && Object.keys(e.files).length > 0);
  const tplReplace = TEMPLATE_RAREZAS.filter((rz) => templates[rz] && ci.data?.templates[rz]);

  const upload = async (path: string, file: File) => {
    const format = imageFormat(file.name);
    if (!format) return { error: { message: t("Irudi-formatu baliogabea.", "Formato de imagen no válido.") } };
    try {
      const bitmap = await createImageBitmap(file);
      bitmap.close();
    } catch {
      return { error: { message: t("Irudia ezin da irakurri.", "No se puede leer la imagen.") } };
    }
    const res = await supabase.storage.from(CARD_BUCKET).upload(path, file, { upsert: true, contentType: format.contentType, cacheControl: "3600" });
    if (!res.error && format.extension !== "webp") await uploadLightWebp(path, file);
    return res;
  };

  // Light WebP copy next to the original (preferred by the cards); original bytes untouched.
  const uploadLightWebp = async (path: string, file: File) => {
    try {
      const bmp = await createImageBitmap(file);
      const max = path.startsWith("templates/") ? 1600 : 800;
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close();
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.85));
      if (blob?.type === "image/webp") await supabase.storage.from(CARD_BUCKET).upload(path.replace(/\.[^.]+$/, ".webp"), blob, { upsert: true, contentType: "image/webp", cacheControl: "31536000" });
    } catch { /* original stays usable */ }
  };

  const runImport = async () => {
    if (!canConfirm) return;
    const reps = [...replacements, ...tplReplace.map((rz) => `${t("Txantiloia", "Plantilla")} ${FILE_OF[rz]}`)];
    if (reps.length && !window.confirm(`${t("Ordezkatuko dira:", "Se reemplazarán:")}\n\n${reps.join("\n")}\n\n${t("Jarraitu?", "¿Continuar?")}`)) return;
    setBusy(true);
    const log: string[] = [];
    let ok = 0, skip = 0, repl = 0, err = 0, jug = 0, ent = 0;
    for (const rz of TEMPLATE_RAREZAS) {
      const f = templates[rz];
      if (!f) continue;
      const format = imageFormat(f.name);
      if (!format) continue;
      const { error } = await upload(TEMPLATE_PATH[rz].replace(/\.png$/, `.${format.extension}`), f);
      if (error) { err++; log.push(`ERROR plantilla ${FILE_OF[rz]}: ${error.message}`); continue; }
      ok++;
      if (rz === "legacy") {
        // Activa la rareza legacy: inactivos → legacy, cartas convertidas, sobres con 1% legacy.
        const { data: n, error: e3 } = await supabase.rpc("admin_activate_legacy");
        if (e3) { err++; log.push(`ERROR legacy: ${e3.message}`); }
        else log.push(t(`Legacy aktibatuta: ${n} jokalari`, `Legacy activada: ${n} jugadores/as convertidos`));
      }
    }
    for (const e of entries) {
      const p = e.chosen ? byId.get(e.chosen) : undefined;
      if (!p) { skip += Object.keys(e.files).length; log.push(`${e.candidates.length > 1 ? "AMBIGUA" : "SIN COINCIDENCIA"}: ${e.folder}`); continue; }
      if (p.es_entrenador) ent++; else jug++;
      for (const rz of RAREZAS) {
        const f = e.files[rz];
        if (!f) { log.push(`PENDIENTE: ${fullName(p)} (${p.id}) · ${FILE_OF[rz]}`); continue; }
        const path = `${p.id}/${FILE_OF[rz]}.${(f.name.split(".").pop() || "webp").toLowerCase()}`;
        const had = existing(p.id, rz);
        const { error } = await upload(path, f);
        if (error) { err++; log.push(`ERROR ${fullName(p)} · ${FILE_OF[rz]}: ${error.message}`); continue; }
        const { error: e2 } = await supabase.from("player_card_images").upsert({ player_id: p.id, rareza: rz, path }, { onConflict: "player_id,rareza" });
        if (e2) { err++; log.push(`ERROR ${fullName(p)} · ${FILE_OF[rz]}: ${e2.message}`); continue; }
        if (had) repl++; else ok++;
      }
    }
    setBusy(false);
    setReport([
      `${t("Aurkitutako pertsonak", "Personas encontradas")}: ${entries.filter((e) => e.chosen).length}`,
      `${t("Jokalariak", "Jugadores")}: ${jug} · ${t("Entrenatzaileak", "Entrenadores")}: ${ent}`,
      `${t("Inportatuak", "Importadas")}: ${ok} · ${t("Ordezkatuak", "Reemplazadas")}: ${repl} · ${t("Saltatuak", "Omitidas")}: ${skip} · ${t("Erroreak", "Errores")}: ${err}`,
      `${t("Koinzidentziarik gabe", "Sin coincidencia")}: ${entries.filter((e) => !e.chosen && e.candidates.length === 0).length} · ${t("Anbiguoak", "Ambiguas")}: ${entries.filter((e) => !e.chosen && e.candidates.length > 1).length}`,
      ...log,
    ]);
    qc.invalidateQueries();
  };

  const downloadPending = () => {
    const rows = [["ID", "Nombre completo", "Tipo", "Equipos", "Faltan"]];
    for (const p of people.data ?? []) {
      const miss = RAREZAS.filter((rz) => !ci.data?.paths[p.id]?.[rz]).map((rz) => FILE_OF[rz]);
      if (miss.length) rows.push([p.id, fullName(p), p.es_entrenador ? "ENTRENADOR" : "JUGADOR", p.equipos, miss.join(", ")]);
    }
    const csv = rows.map((r) => r.map((c) => { let v = String(c); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = "fotos_pendientes.csv";
    a.click();
  };

  const single = async (p: Person, rz: Rareza, file: File | null) => {
    const had = existing(p.id, rz);
    if (file) {
      if (had && !window.confirm(t(`${FILE_OF[rz]} argazkia ordezkatu?`, `¿Reemplazar la foto ${FILE_OF[rz]} de ${fullName(p)}?`))) return;
      const path = `${p.id}/${FILE_OF[rz]}.${(file.name.split(".").pop() || "webp").toLowerCase()}`;
      const { error } = await upload(path, file);
      if (error) return alert(error.message);
      const { error: e2 } = await supabase.from("player_card_images").upsert({ player_id: p.id, rareza: rz, path }, { onConflict: "player_id,rareza" });
      if (e2) return alert(e2.message);
    } else if (had) {
      if (!window.confirm(t("Argazkia ezabatu?", `¿Eliminar la foto ${FILE_OF[rz]} de ${fullName(p)}?`))) return;
      const { error } = await supabase.from("player_card_images").delete().eq("player_id", p.id).eq("rareza", rz);
      if (error) return alert(error.message);
      await supabase.storage.from(CARD_BUCKET).remove([had]);
    }
    qc.invalidateQueries({ queryKey: ["card-images"] });
  };

  // Banner de un logro: banners/<id>.<ext>; al reemplazar o borrar se quitan las copias anteriores.
  const saveBanner = async (id: string, file: File | null) => {
    const old = banners.data?.paths[id] ?? [];
    if (file) {
      const format = imageFormat(file.name);
      if (!format) return alert(t("Irudi-formatu baliogabea.", "Formato de imagen no válido."));
      if (old.length && !window.confirm(t("Bannerra ordezkatu?", "¿Reemplazar el banner?"))) return;
      if (old.length) await supabase.storage.from(CARD_BUCKET).remove(old);
      const { error } = await upload(`${BANNER_FOLDER}/${id}.${format.extension}`, file);
      if (error) return alert(error.message);
    } else if (old.length) {
      if (!window.confirm(t("Bannerra ezabatu?", "¿Eliminar el banner?"))) return;
      const { error } = await supabase.storage.from(CARD_BUCKET).remove(old);
      if (error) return alert(error.message);
    }
    qc.invalidateQueries({ queryKey: ["banner-images"] });
  };

  const list = useMemo(() => {
    const f = norm(filter);
    return (people.data ?? []).filter(
      (p) =>
        (!f || norm(`${fullName(p)} ${p.alias ?? ""} ${p.equipos}`).includes(f)) &&
        (!onlyMissing || RAREZAS.some((rz) => !ci.data?.paths[p.id]?.[rz])),
    );
  }, [people.data, filter, onlyMissing, ci.data]);

  if (!canManageAll) return <div className="p-10 text-center text-sm text-muted-foreground">{t("super_admin bakarrik.", "Sólo super_admin.")}</div>;

  const Thumb = ({ src }: { src?: string }) =>
    src ? (
      <img src={src} alt="" loading="lazy" className="h-14 w-11 rounded object-cover" />
    ) : (
      <div className="grid h-14 w-11 place-items-center rounded bg-muted text-muted-foreground"><UserRound className="h-5 w-5" /></div>
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <BackButton />
      <h1 className="mt-3 font-display text-4xl">{t("Argazkien kudeaketa", "Gestión de fotografías")}</h1>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-card">
        <h2 className="font-display text-2xl">{t("Txantiloiak", "Plantillas")}</h2>
        <div className="mt-2 flex flex-wrap gap-4">
          {TEMPLATE_RAREZAS.map((rz) => (
            <div key={rz} className="text-center text-xs">
              {ci.data?.templates[rz] ? <img src={ci.data.templates[rz]} alt="" className="h-32 rounded object-contain" /> : <div className="grid h-32 w-24 place-items-center rounded bg-muted">—</div>}
              <div className="mt-1">ficha_{FILE_OF[rz]}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-card">
        <h2 className="font-display text-2xl">{t("Lorpenen bannerrak", "Banners de logros")}</h2>
        <p className="text-sm text-muted-foreground">
          {t(
            "800 × 160 px (5:1), WebP edo PNG. Lorpen baten bannerra irudia igo arte ezin da aukeratu.",
            "800 × 160 px (5:1), WebP o PNG. El banner de un logro no se puede elegir hasta que subas su imagen.",
          )}
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LOGROS.map((l) => (
            <div key={l.id} className="rounded-xl border border-border p-2 text-xs">
              {banners.data?.urls[l.id] ? (
                <img src={banners.data.urls[l.id]} alt="" loading="lazy" className="aspect-[5/1] w-full rounded object-cover" />
              ) : (
                <div className="grid aspect-[5/1] w-full place-items-center rounded bg-muted text-muted-foreground">—</div>
              )}
              <div className="mt-2 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{t(l.titulo[0], l.titulo[1])}</div>
                  <div className="truncate text-muted-foreground">{l.id}</div>
                </div>
                <label className="cursor-pointer text-primary" aria-label={`${t("Bannerra igo", "Subir banner")} · ${l.id}`}>
                  <Upload className="h-4 w-4" />
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { saveBanner(l.id, e.target.files?.[0] ?? null); e.target.value = ""; }} />
                </label>
                {banners.data?.urls[l.id] && (
                  <button type="button" onClick={() => saveBanner(l.id, null)} className="text-destructive" aria-label={`${t("Bannerra ezabatu", "Eliminar banner")} · ${l.id}`}><Trash2 className="h-4 w-4" /></button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-card">
        <h2 className="font-display text-2xl">{t("Inportatu fotos_jugadores", "Importar fotos_jugadores")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("Aukeratu fotos_jugadores karpeta. Ez da ezer inportatuko berretsi arte.", "Selecciona la carpeta fotos_jugadores. No se importa nada hasta que confirmes.")}
        </p>
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
          <Upload className="h-4 w-4" /> {t("Karpeta aukeratu", "Seleccionar carpeta")}
          <input type="file" multiple className="hidden" {...({ webkitdirectory: "", directory: "" } as object)} onChange={(e) => onPick(e.target.files)} />
        </label>

        {(entries.length > 0 || Object.keys(templates).length > 0) && (
          <>
            {Object.keys(templates).length > 0 && (
              <p className="mt-3 text-sm">
                {t("Txantiloiak", "Plantillas")}: {TEMPLATE_RAREZAS.filter((rz) => templates[rz]).map((rz) => `ficha_${FILE_OF[rz]}${tplReplace.includes(rz) ? ` (${t("ordezkatuko da", "se reemplazará")})` : ""}`).join(", ")}
              </p>
            )}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr><th className="p-2">{t("Karpeta", "Carpeta")}</th><th className="p-2">{t("Pertsona", "Persona")}</th>{RAREZAS.map((rz) => <th key={rz} className="p-2">{FILE_OF[rz]}</th>)}</tr>
                </thead>
                <tbody>
                  {entries.map((e, idx) => {
                    const p = e.chosen ? byId.get(e.chosen) : undefined;
                    const opts = e.candidates.length ? e.candidates : (people.data ?? []).map((x) => x.id);
                    return (
                      <tr key={e.folder} className="border-t border-border align-top">
                        <td className="p-2" translate="no">{e.folder}</td>
                        <td className="p-2">
                          <div className={`text-xs font-semibold ${p ? "text-primary" : "text-destructive"}`}>
                            {p ? t("Berretsita", "Coincidencia confirmada") : e.candidates.length > 1 ? t("Anbiguoa", "Coincidencia ambigua") : t("Ez da aurkitu", "Persona no encontrada")}
                          </div>
                          <select
                            className="mt-1 w-56 rounded border border-border bg-background px-2 py-1 text-xs"
                            value={e.chosen ?? ""}
                            onChange={(ev) => setEntries(entries.map((x, i) => (i === idx ? { ...x, chosen: ev.target.value || null } : x)))}
                          >
                            <option value="">{t("— aukeratu —", "— elegir —")}</option>
                            {opts.map((id) => { const q = byId.get(id)!; return <option key={id} value={id}>{fullName(q)} · {q.equipos || "—"} · {q.es_entrenador ? "ENT" : "JUG"}</option>; })}
                          </select>
                        </td>
                        {RAREZAS.map((rz) => (
                          <td key={rz} className="p-2 text-xs">
                            {!e.files[rz] ? <span className="text-muted-foreground">{t("Zain", "Pendiente")}</span>
                              : existing(e.chosen, rz) ? <span className="text-warning-foreground">{t("Ordezkatuko da", "Se reemplazará")}</span>
                              : <span className="text-primary">{t("Prest", "Lista")}</span>}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
        {picked !== null && entries.length === 0 && Object.keys(templates).length === 0 && (
          <p className="mt-3 text-sm text-destructive">
            {t(
              `${picked} fitxategi, baina baliozko argazkirik ez. Egitura: jugadores/Izena_Abizena/comun.webp`,
              `${picked} archivos leídos, pero ninguna foto válida. Estructura esperada: jugadores/Nombre_Apellido/comun.webp (raro, legendario) y plantillas/ficha_comun.png (ficha_raro, ficha_legendario, ficha_legacy)…`,
            )}
          </p>
        )}
        {picked !== null && (
          <>
            {!canConfirm && (entries.length > 0 || Object.keys(templates).length > 0) && (
              <p className="mt-3 text-xs text-muted-foreground">
                {t("Aukeratu pertsona bat karpeta bakoitzeko gutxienez.", "Asigna una persona al menos a una carpeta (o incluye plantillas) para poder confirmar.")}
              </p>
            )}
            <button type="button" disabled={busy || !canConfirm} onClick={runImport} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
              {busy ? t("Inportatzen…", "Importando…") : t("Berretsi inportazioa", "Confirmar importación")}
            </button>
          </>
        )}
        {report && <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs">{report.join("\n")}</pre>}
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl">{t("Pertsonak", "Personas")}</h2>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("Bilatu…", "Buscar…")} className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm" />
          <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />{t("Argazkirik gabe", "Sin fotos")}</label>
          <button type="button" onClick={downloadPending} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm"><Download className="h-4 w-4" />{t("Zain daudenak", "Pendientes (CSV)")}</button>
        </div>
        <div className="mt-3 divide-y divide-border">
          {list.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 py-2">
              <div className="min-w-48 flex-1">
                <div translate="no" className="font-semibold">{fullName(p)}</div>
                <div className="text-xs text-muted-foreground">{p.equipos || "—"} · {p.es_entrenador ? t("Entrenatzailea", "Entrenador/a") : t("Jokalaria", "Jugador/a")}</div>
              </div>
              {RAREZAS.map((rz) => (
                <div key={rz} className="flex items-center gap-1">
                  <Thumb src={ci.data?.photos[p.id]?.[rz]} />
                  <div className="flex flex-col gap-1 text-[10px]">
                    <span>{FILE_OF[rz]}</span>
                    <label className="cursor-pointer text-primary">
                      <Upload className="h-3.5 w-3.5" />
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { single(p, rz, e.target.files?.[0] ?? null); e.target.value = ""; }} />
                    </label>
                    {ci.data?.paths[p.id]?.[rz] && <button type="button" onClick={() => single(p, rz, null)} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

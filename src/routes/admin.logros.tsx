import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BackButton } from "@/components/back-button";
import { AdminGuard } from "@/components/admin-guard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useT } from "@/lib/i18n";
import { CARD_BUCKET, imageFormat } from "@/lib/card-images";
import { BANNER_FOLDER, TIPOS_LOGRO, useBannerImages, useLogros, type Logro } from "@/lib/logros";

export const Route = createFileRoute("/admin/logros")({
  head: () => ({
    meta: [
      { title: "Gestión de logros · BZG Fantasy" },
      { name: "description", content: "Añadir y eliminar logros y subir sus banners." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <AdminGuard>
      <Page />
    </AdminGuard>
  ),
});

const empty = { tipo: "fiel", meta: 5, teamId: "", tituloEu: "", tituloEs: "", descEu: "", descEs: "" };
const field = "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm";

function Page() {
  const t = useT();
  const { canManageAll } = useAuth();
  const qc = useQueryClient();
  const logros = useLogros(canManageAll);
  const banners = useBannerImages();
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const teams = useQuery({
    queryKey: ["admin-logros-equipos"],
    enabled: canManageAll,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("club_teams")
        .select("id, nombre, club_seasons!inner(is_active)")
        .eq("club_seasons.is_active", true)
        .order("nombre");
      if (error) throw error;
      return data ?? [];
    },
  });

  if (!canManageAll) {
    return <div className="p-10 text-center text-muted-foreground">{t("super_admin bakarrik.", "Sólo super_admin.")}</div>;
  }

  const tipo = TIPOS_LOGRO.find((x) => x.id === f.tipo);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["logros"] });
    qc.invalidateQueries({ queryKey: ["my-logros"] });
    qc.invalidateQueries({ queryKey: ["user-banners"] });
  };

  const add = async () => {
    setMsg(null);
    if (!f.tituloEu.trim() || !f.tituloEs.trim()) return setMsg(t("Izenburua falta da bi hizkuntzetan.", "Falta el título en los dos idiomas."));
    if (f.tipo === "equipo" && !f.teamId) return setMsg(t("Aukeratu talde bat.", "Elige un equipo."));
    setBusy(true);
    const { error } = await supabase.rpc("admin_save_logro", {
      _tipo: f.tipo,
      _meta: tipo?.meta ? f.meta : 1,
      _team_id: (f.tipo === "equipo" ? f.teamId : null) as string,
      _titulo_eu: f.tituloEu,
      _titulo_es: f.tituloEs,
      _descripcion_eu: f.descEu,
      _descripcion_es: f.descEs,
    });
    setBusy(false);
    if (error) return setMsg(error.message);
    setF(empty);
    setMsg(t("Lorpena gehituta.", "Logro añadido."));
    refresh();
  };

  // Banner de un logro: banners/<id>.<ext>, con los bytes originales; al reemplazar o borrar se quitan las copias anteriores.
  const saveBanner = async (id: string, file: File | null) => {
    const old = banners.data?.paths[id] ?? [];
    if (file) {
      const format = imageFormat(file.name);
      if (!format) return alert(t("Irudi-formatu baliogabea.", "Formato de imagen no válido."));
      if (old.length && !window.confirm(t("Bannerra ordezkatu?", "¿Reemplazar el banner?"))) return;
      if (old.length) await supabase.storage.from(CARD_BUCKET).remove(old);
      const { error } = await supabase.storage
        .from(CARD_BUCKET)
        .upload(`${BANNER_FOLDER}/${id}.${format.extension}`, file, { upsert: true, contentType: format.contentType, cacheControl: "3600" });
      if (error) return alert(error.message);
    } else if (old.length) {
      if (!window.confirm(t("Bannerra ezabatu?", "¿Eliminar el banner?"))) return;
      const { error } = await supabase.storage.from(CARD_BUCKET).remove(old);
      if (error) return alert(error.message);
    }
    qc.invalidateQueries({ queryKey: ["banner-images"] });
  };

  const remove = async (l: Logro) => {
    const ok = window.confirm(
      t(
        `"${l.titulo_eu}" lorpena ezabatu? Lortu duten erabiltzaileek galdu egingo dute, baita bere bannerra ere.`,
        `¿Eliminar el logro «${l.titulo_es}»? Quienes lo tengan lo perderán, junto con su banner.`,
      ),
    );
    if (!ok) return;
    const { error } = await supabase.rpc("admin_delete_logro", { _id: l.id });
    if (error) return alert(error.message);
    const old = banners.data?.paths[l.id] ?? [];
    if (old.length) await supabase.storage.from(CARD_BUCKET).remove(old);
    qc.invalidateQueries({ queryKey: ["banner-images"] });
    refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <BackButton />
      <h1 className="mt-3 font-display text-4xl">{t("Lorpenen kudeaketa", "Gestión de logros")}</h1>
      <p className="text-sm text-muted-foreground">
        {t(
          "Gehitu edo ezabatu lorpenak eta igo bakoitzaren bannerra (800 × 160 px, WebP edo PNG). Bannerra ezin da aukeratu irudia igo arte.",
          "Añade o elimina logros y sube el banner de cada uno (800 × 160 px, WebP o PNG). Un banner no se puede elegir hasta que subas su imagen.",
        )}
      </p>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-card" aria-labelledby="nuevo-logro">
        <h2 id="nuevo-logro" className="font-display text-2xl">{t("Lorpen berria", "Nuevo logro")}</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            {t("Araua", "Regla")}
            <select className={field} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>
              {TIPOS_LOGRO.map((x) => (
                <option key={x.id} value={x.id}>{t(x.nombre[0], x.nombre[1])}</option>
              ))}
            </select>
          </label>
          {tipo?.meta && (
            <label className="text-sm">
              {t("Kopurua (helburua)", "Cantidad (meta)")}
              <input type="number" min={1} className={field} value={f.meta} onChange={(e) => setF({ ...f, meta: Math.max(1, Math.floor(Number(e.target.value) || 1)) })} />
            </label>
          )}
          {f.tipo === "equipo" && (
            <label className="text-sm">
              {t("Taldea", "Equipo")}
              <select className={field} value={f.teamId} onChange={(e) => setF({ ...f, teamId: e.target.value })}>
                <option value="">—</option>
                {(teams.data ?? []).map((x) => (
                  <option key={x.id} value={x.id} translate="no">{x.nombre}</option>
                ))}
              </select>
            </label>
          )}
          <label className="text-sm md:col-start-1">
            {t("Izenburua (euskaraz)", "Título (euskera)")}
            <input className={field} maxLength={60} value={f.tituloEu} onChange={(e) => setF({ ...f, tituloEu: e.target.value })} />
          </label>
          <label className="text-sm">
            {t("Izenburua (gaztelaniaz)", "Título (castellano)")}
            <input className={field} maxLength={60} value={f.tituloEs} onChange={(e) => setF({ ...f, tituloEs: e.target.value })} />
          </label>
          <label className="text-sm">
            {t("Azalpena (euskaraz)", "Descripción (euskera)")}
            <input className={field} maxLength={200} value={f.descEu} onChange={(e) => setF({ ...f, descEu: e.target.value })} />
          </label>
          <label className="text-sm">
            {t("Azalpena (gaztelaniaz)", "Descripción (castellano)")}
            <input className={field} maxLength={200} value={f.descEs} onChange={(e) => setF({ ...f, descEs: e.target.value })} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="button" onClick={add} disabled={busy}>{t("Lorpena gehitu", "Añadir logro")}</Button>
          {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-card" aria-labelledby="lista-logros">
        <h2 id="lista-logros" className="font-display text-2xl">
          {t("Lorpenak", "Logros")} {logros.data ? `(${logros.data.length})` : ""}
        </h2>
        {logros.isError && <p role="alert" className="mt-2 text-sm text-destructive">{t("Ezin izan dira lorpenak kargatu.", "No se pudieron cargar los logros.")}</p>}
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(logros.data ?? []).map((l) => {
            const url = banners.data?.urls[l.id];
            const titulo = t(l.titulo_eu, l.titulo_es);
            return (
              <li key={l.id} className="rounded-xl border border-border p-2 text-xs">
                {url ? (
                  <img src={url} alt="" loading="lazy" className="aspect-[5/1] w-full rounded object-cover" />
                ) : (
                  <div className="grid aspect-[5/1] w-full place-items-center rounded bg-muted text-muted-foreground">{t("Bannerrik gabe", "Sin banner")}</div>
                )}
                <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <div className="break-words text-sm font-semibold">{titulo}</div>
                    <div className="break-words text-muted-foreground">{t(l.descripcion_eu, l.descripcion_es)}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <label className="cursor-pointer text-primary" aria-label={`${t("Bannerra igo", "Subir banner")} · ${titulo}`}>
                      <Upload className="h-4 w-4" aria-hidden />
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { saveBanner(l.id, e.target.files?.[0] ?? null); e.target.value = ""; }} />
                    </label>
                    {url && (
                      <button type="button" onClick={() => saveBanner(l.id, null)} className="text-xs text-destructive underline">
                        {t("Kendu irudia", "Quitar imagen")}
                      </button>
                    )}
                    <button type="button" onClick={() => remove(l)} className="text-destructive" aria-label={`${t("Lorpena ezabatu", "Eliminar logro")} · ${titulo}`}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

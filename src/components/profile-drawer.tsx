import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleHelp, Lock, LogOut, Trophy } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { LangToggle, useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { openGuidedTour } from "@/components/guided-tour";
import { useDisplayPoints } from "@/hooks/use-display-points";
import { userRankingSummary } from "@/lib/user-ranking-summary";
import { bannerDisponible, logroDesbloqueado, useBannerImages, useLogros, useMyLogros } from "@/lib/logros";

const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join("").toUpperCase() || "?";

/** Barra lateral de perfil (estilo X): datos del usuario, logros y banner a mostrar. */
export function ProfileDrawer() {
  const { user, displayName, signOut, isStaff, isSuperAdmin, isManager, isAdmin, isAdminMisiones } = useAuth();
  const t = useT();
  const displayPts = useDisplayPoints();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const userId = user?.id ?? "";
  const canPlay = !isStaff;
  const name = displayName ?? t("Erabiltzailea", "Usuario");
  const roleLabel = isSuperAdmin
    ? "Super admin"
    : isManager
      ? "Manager"
      : isAdmin
        ? "Admin"
        : isAdminMisiones
          ? t("Misioen administratzailea", "Admin misiones")
          : t("Erabiltzailea", "Usuario");

  const profile = useQuery({
    queryKey: ["my-profile", userId],
    enabled: open && !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("username, banner").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const summary = useQuery({
    queryKey: ["team-user-ranking-summary", userId],
    enabled: open && !!userId && canPlay,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("user_ranking");
      if (error) throw error;
      return userRankingSummary(data ?? [], userId, t("Erabiltzailea", "Usuario"));
    },
  });
  const logros = useMyLogros(open && canPlay);
  const catalogo = useLogros(open && canPlay);
  const conseguidos = (logros.data ?? []).filter((l) => l.conseguido).length;
  const images = useBannerImages();
  const urls = images.data?.urls ?? {};
  const active = profile.data?.banner ?? null;
  const activeUrl = active ? urls[active] : undefined;

  const setBanner = useMutation({
    mutationFn: async (id: string | null) => {
      const { error } = await supabase.rpc("set_banner", id ? { _id: id } : {});
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-profile", userId] });
      qc.invalidateQueries({ queryKey: ["user-banners"] });
    },
    onError: () => toast.error(t("Ezin izan da bannerra aldatu.", "No se pudo cambiar el banner.")),
  });

  async function handleSignOut() {
    if (!window.confirm(t("Saioa itxi nahi duzu?", "¿Deseas cerrar sesión?"))) return;
    setOpen(false);
    await signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (!user) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={t("Profila ireki", "Abrir perfil")}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary font-display text-base text-primary-foreground shadow-card"
        >
          <span translate="no" aria-hidden>{initials(name)}</span>
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[86%] flex-col gap-0 overflow-y-auto p-0 sm:max-w-sm">
        <div className="relative shrink-0 overflow-hidden border-b border-border bg-secondary/60 px-5 pb-4 pt-10">
          {activeUrl && (
            <>
              <img src={activeUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-black/55" />
            </>
          )}
          <div className={`relative ${activeUrl ? "text-white" : ""}`}>
            <div className="grid h-14 w-14 place-items-center rounded-full bg-primary font-display text-2xl text-primary-foreground shadow-card">
              <span translate="no" aria-hidden>{initials(name)}</span>
            </div>
            <SheetTitle translate="no" className={`mt-3 break-words text-left font-display text-2xl ${activeUrl ? "text-white" : ""}`}>
              {name}
            </SheetTitle>
            <SheetDescription className={`text-left text-xs ${activeUrl ? "text-white/80" : ""}`}>
              {profile.data?.username && <span translate="no">@{profile.data.username} · </span>}
              {roleLabel}
            </SheetDescription>
            {canPlay && summary.data && (
              <div className="mt-3 flex gap-5 text-sm">
                <span><strong className="font-display text-lg">{summary.data.posicion}.</strong> {t("postua", "puesto")}</span>
                <span><strong className="font-display text-lg">{displayPts(summary.data.puntos)}</strong> pts</span>
              </div>
            )}
          </div>
        </div>

        {canPlay && (
          <section className="shrink-0 px-5 py-4" aria-labelledby="logros-titulo">
            <h2 id="logros-titulo" className="flex items-center gap-2 font-display text-xl">
              <Trophy className="h-5 w-5 text-gold" aria-hidden /> {t("Lorpenak eta bannerrak", "Logros y banners")}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {t(
                "Lorpen bakoitzak banner bat ematen du. Aukeratu sailkapenean erakutsi nahi duzuna.",
                "Cada logro da un banner. Elige el que quieres mostrar en la clasificación.",
              )}
            </p>
            {(logros.isPending || catalogo.isPending) && <p className="mt-3 text-sm text-muted-foreground">{t("Kargatzen…", "Cargando…")}</p>}
            {(logros.isError || catalogo.isError) && <p role="alert" className="mt-3 text-sm text-destructive">{t("Ezin izan dira lorpenak kargatu.", "No se pudieron cargar los logros.")}</p>}
            {logros.data && catalogo.data && (
              <p className="mt-2 text-xs font-semibold tabular-nums">
                {conseguidos}/{catalogo.data.length} {t("lortuta", "conseguidos")}
              </p>
            )}
            {logros.data && catalogo.data && (
              <ul className="mt-3 space-y-2">
                {catalogo.data.map((l) => {
                  const p = logros.data.find((x) => x.id === l.id);
                  const done = logroDesbloqueado(p);
                  const usable = bannerDisponible(l.id, logros.data, urls);
                  const isActive = active === l.id;
                  return (
                    <li key={l.id} className={`rounded-xl border p-3 ${isActive ? "border-primary bg-primary/5" : "border-border bg-card"} ${done ? "" : "opacity-70"}`}>
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm font-semibold">
                            {done ? <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden /> : <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
                            <span className="break-words">{t(l.titulo_eu, l.titulo_es)}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">{t(l.descripcion_eu, l.descripcion_es)}</p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">{p ? `${p.progreso}/${p.meta}` : ""}</span>
                      </div>
                      {p && !done && p.meta > 0 && (
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden>
                          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((p.progreso / p.meta) * 100)}%` }} />
                        </div>
                      )}
                      {urls[l.id] && (
                        <img src={urls[l.id]} alt="" loading="lazy" className={`mt-2 aspect-[5/1] w-full rounded-lg object-cover ${done ? "" : "grayscale"}`} />
                      )}
                      {done && !urls[l.id] && (
                        <p className="mt-2 text-xs text-muted-foreground">{t("Bannerra laster egongo da.", "Banner disponible próximamente.")}</p>
                      )}
                      {usable && (
                        <Button
                          type="button"
                          size="sm"
                          variant={isActive ? "outline" : "default"}
                          className="mt-2 w-full"
                          disabled={setBanner.isPending}
                          onClick={() => setBanner.mutate(isActive ? null : l.id)}
                          aria-label={`${isActive ? t("Kendu bannerra", "Quitar banner") : t("Erabili bannerra", "Usar banner")} · ${t(l.titulo_eu, l.titulo_es)}`}
                        >
                          {isActive ? t("Kendu bannerra", "Quitar banner") : t("Erabili bannerra", "Usar banner")}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        <div className="mt-auto shrink-0 space-y-3 border-t border-border px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">{t("Hizkuntza", "Idioma")}</span>
            <LangToggle />
          </div>
          <Button type="button" variant="outline" className="w-full justify-start" onClick={() => { setOpen(false); openGuidedTour(); }}>
            <CircleHelp aria-hidden /> {t("Laguntza-ibilbidea", "Tutorial guiado")}
          </Button>
          <Button type="button" variant="outline" className="w-full justify-start" onClick={handleSignOut}>
            <LogOut aria-hidden /> {t("Saioa itxi", "Cerrar sesión")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, ExternalLink, Package, QrCode, Sparkles, Trophy } from "lucide-react";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { openGuidedTour, TOUR_COMPLETED_EVENT } from "@/components/guided-tour";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/misiones")({
  head: () => ({
    meta: [
      { title: "Misiones · BZG Fantasy" },
      {
        name: "description",
        content:
          "Completa misiones para ganar sobres y escanea el QR del pabellón para conseguir un sobre premium.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Misiones · BZG Fantasy" },
      { property: "og:description", content: "Misiones del club y canje de códigos para conseguir sobres en BZG Fantasy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    qr: typeof s.qr === "string" ? s.qr : undefined,
  }),
  component: MisionesPage,
});

interface MisionRow {
  id: string;
  nombre: string;
  descripcion: string;
  recompensa_sobres: number;
  tipo_sobre: string;
  requiere_qr: boolean | null;
  semanal: boolean;
  espera_segundos: number;
  enlace: string | null;
}

function weekStart() {
  const d = new Date();
  const day = (d.getDay() + 6) % 7;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.getTime();
}

const TUTORIAL_MISSION_ID = "a8d4a001-7985-4f2a-a23b-b2079a97bd01";
const FEDERATION_MISSION_ID = "a8d4a002-7985-4f2a-a23b-b2079a97bd02";
const BZG_MISSION_ID = "a8d4a003-7985-4f2a-a23b-b2079a97bd03";

const missionCopy: Record<
  string,
  { title: [string, string]; description: [string, string]; url?: string }
> = {
  [TUTORIAL_MISSION_ID]: {
    title: ["Osatu tutoriala", "Completa el tutorial"],
    description: [
      "Ikusi tutorial gidatua amaierara arte.",
      "Mira el tutorial guiado hasta el final.",
    ],
  },
  [FEDERATION_MISSION_ID]: {
    title: ["Bisitatu Federazioa", "Visita la Federación"],
    description: [
      "Bisitatu Federazioa emaitzak eta jardunaldiak ikusteko.",
      "Visita la Federación para ver los resultados y sus jornadas",
    ],
    url: "https://www.fvbm.eus/index?del=0",
  },
  [BZG_MISSION_ID]: {
    title: ["Bisitatu BerdeZuriGorri!", "¡Visita BerdeZuriGorri!"],
    description: [
      "Bisitatu BerdeZuriGorriren webgune ofiziala!",
      "Visita la pagina oficial de BerdeZuriGorri!!",
    ],
    url: "https://www.bzg.eus/",
  },
  "a8d4a004-7985-4f2a-a23b-b2079a97bd04": {
    title: ["Jarraitu BerdeZuriGorri TikTok-en", "Sigue a BerdeZuriGorri en TikTok"],
    description: [
      "Jarraitu BerdeZuriGorri TikTok-en. Saria minutu bat geroago.",
      "Sigue a BerdeZuriGorri en TikTok. Recompensa tras 1 minuto.",
    ],
    url: "https://www.tiktok.com/@bzg.juveniless",
  },
  "a8d4a005-7985-4f2a-a23b-b2079a97bd05": {
    title: ["Jarraitu BerdeZuriGorri Instagram-en", "Sigue a BerdeZuriGorri en Instagram"],
    description: [
      "Jarraitu BerdeZuriGorri Instagram-en. Saria minutu bat geroago.",
      "Sigue a BerdeZuriGorri en Instagram. Recompensa tras 1 minuto.",
    ],
    url: "https://www.instagram.com/berdezurigorri/",
  },
  "a8d4a006-7985-4f2a-a23b-b2079a97bd06": {
    title: ["Eman like TikTok-eko azken argitalpenari", "Da like a la última publicación de TikTok"],
    description: [
      "Astero berrabiarazten da. Saria minutu bat geroago.",
      "Se reinicia cada semana. Recompensa tras 1 minuto.",
    ],
    url: "https://www.tiktok.com/@bzg.juveniless",
  },
  "a8d4a007-7985-4f2a-a23b-b2079a97bd07": {
    title: [
      "Eman like Instagram-eko azken argitalpenari",
      "Da like a la última publicación de Instagram",
    ],
    description: [
      "Astero berrabiarazten da. Saria minutu bat geroago.",
      "Se reinicia cada semana. Recompensa tras 1 minuto.",
    ],
    url: "https://www.instagram.com/berdezurigorri/",
  },
  "55c68bb8-9bb5-4f2b-b2d0-cacaa0f74b41": {
    title: ["Jarraitu Fantasyren Instagram kontu ofiziala", "Sigue a la cuenta oficial de Instagram del fantasy"],
    description: ["", ""],
  },
  "6f91aba0-fbd9-434e-8284-60e070340988": {
    title: ["Jarraitu BZGren Facebook kontu ofiziala", "Sigue la cuenta oficial del BZG en Facebook"],
    description: ["", ""],
  },
  "e89454c9-2504-4001-ba2f-63e42be167b6": {
    title: ["Eman atsegin dut BZGren Facebookeko azken argitalpenari", "Dale like a la ultima publicación de Facebook de BZG"],
    description: ["", ""],
  },
};

function MisionesPage() {
  const { user, loading, isStaff } = useAuth();
  const { qr } = Route.useSearch();
  const t = useT();

  if (loading)
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center text-muted-foreground">
        {t("Kargatzen…", "Cargando…")}
      </div>
    );

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center">
        <BackButton />
        <h1 className="mt-4 font-display text-3xl">{t("Misioak", "Misiones")}</h1>
        <p className="mt-2 text-muted-foreground">
          {t(
            "Hasi saioa misioak egiteko eta gutunazalak lortzeko.",
            "Inicia sesión para completar misiones y conseguir sobres.",
          )}
        </p>
        <Link
          to="/auth"
          className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          {t("Sartu", "Entrar")}
        </Link>
      </div>
    );
  }

  if (isStaff) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center">
        <BackButton />
        <h1 className="mt-4 font-display text-3xl">{t("Joko-atala", "Sección de juego")}</h1>
        <p className="mt-2 text-muted-foreground">
          {t(
            "Administrazio-kontuek ez dute misiorik ez gutunazalik.",
            "Las cuentas de administración no tienen misiones ni sobres.",
          )}
        </p>
      </div>
    );
  }

  return <Inner userId={user.id} initialQr={qr} />;
}

function Inner({ userId, initialQr }: { userId: string; initialQr?: string }) {
  const qc = useQueryClient();
  const t = useT();
  const navigate = useNavigate();
  const [codigo, setCodigo] = useState(initialQr ?? "");
  const [waiting, setWaiting] = useState<Record<string, boolean>>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);
  // Persist mission wait start so mobile tab suspension doesn't lose the timer.
  const [tick, setTick] = useState(0);
  const waitKey = (id: string) => `bzg-mision-wait-${id}`;
  const waitStart = (id: string) => {
    if (typeof window === "undefined" || tick === 0) return null;
    const v = Number(window.localStorage.getItem(waitKey(id)));
    return Number.isFinite(v) && v > 0 ? v : null;
  };
  // Token cached so the wait start can be sent with keepalive in the same tap:
  // on phones the page is suspended when TikTok/Instagram opens and a normal
  // request is cancelled before the server records the start.
  const accessToken = useRef<string | null>(null);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      accessToken.current = data.session?.access_token ?? null;
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      accessToken.current = session?.access_token ?? null;
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  const startServerWait = (id: string) => {
    const token = accessToken.current;
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
    if (token && url && key) {
      void fetch(`${url}/rest/v1/rpc/start_mision`, {
        method: "POST",
        keepalive: true,
        headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ _mision_id: id }),
      }).catch(() => undefined);
    } else {
      void supabase.rpc("start_mision", { _mision_id: id });
    }
  };
  // When the user comes back, make sure the server has the start. If it was
  // lost, register it now and align the local countdown with the server.
  const syncing = useRef(false);
  const syncServerWaits = async () => {
    if (syncing.current) return;
    const pending = Object.keys(window.localStorage)
      .filter((k) => k.startsWith("bzg-mision-wait-"))
      .map((k) => k.slice("bzg-mision-wait-".length));
    if (pending.length === 0) return;
    syncing.current = true;
    try {
      const { data, error } = await supabase
        .from("user_wallet")
        .select("mision_starts")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) return;
      const starts = (data?.mision_starts ?? {}) as Record<string, unknown>;
      for (const id of pending) {
        const server = Number(starts[id]);
        if (Number.isFinite(server) && server > 0 && Date.now() / 1000 - server <= 86400) continue;
        const { error: e } = await supabase.rpc("start_mision", { _mision_id: id });
        if (!e) window.localStorage.setItem(`bzg-mision-wait-${id}`, String(Date.now()));
        else if (e.message?.includes("no encontrada")) window.localStorage.removeItem(`bzg-mision-wait-${id}`);
      }
      setTick((n) => n + 1);
    } finally {
      syncing.current = false;
    }
  };
  useEffect(() => {
    void syncServerWaits();
    const onBack = () => {
      if (document.visibilityState === "visible") void syncServerWaits();
    };
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    return () => {
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("focus", onBack);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  useEffect(() => {
    const iv = window.setInterval(() => setTick((n) => n + 1), 1000);
    const onVis = () => setTick((n) => n + 1);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => {
      window.clearInterval(iv);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
    };
  }, []);

  const wallet = useQuery({
    queryKey: ["wallet", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("user_wallet")
        .select("sobres, sobres_premium, sobres_olentzero, sobres_inocente")
        .eq("user_id", userId)
        .maybeSingle();
      return {
        sobres: data?.sobres ?? 0,
        premium: (data as { sobres_premium?: number } | null)?.sobres_premium ?? 0,
        olentzero: data?.sobres_olentzero ?? 0,
        inocente: data?.sobres_inocente ?? 0,
      };
    },
  });

  const misiones = useQuery({
    queryKey: ["misiones", userId],
    queryFn: async (): Promise<{ mision: MisionRow; claimed: boolean }[]> => {
      const [{ data: ms }, { data: um }] = await Promise.all([
        supabase
          .from("misiones")
          .select("id, nombre, descripcion, recompensa_sobres, tipo_sobre, requiere_qr, semanal, espera_segundos, enlace")
          .eq("is_active", true)
          .is("caduca_at", null)
          .order("created_at"),
        supabase.from("user_misiones").select("mision_id, claimed_at").eq("user_id", userId),
      ]);
      const claimedAt = new Map((um ?? []).map((r) => [r.mision_id, r.claimed_at]));
      const ws = weekStart();
      return ((ms ?? []) as unknown as MisionRow[]).map((m) => {
        const at = claimedAt.get(m.id);
        return {
          mision: m,
          claimed: !!at && (!m.semanal || new Date(at).getTime() >= ws),
        };
      });
    },
  });

  const claimMut = useMutation({
    mutationFn: async (misionId: string) => {
      const { data, error } = await supabase.rpc("claim_mision", { _mision_id: misionId });
      if (error) throw error;
      return data as number;
    },
    onSuccess: (_d, misionId) => {
      window.localStorage.removeItem(`bzg-mision-wait-${misionId}`);
      toast.success(t("Saria lortuta!", "¡Recompensa conseguida!"));
      qc.invalidateQueries({ queryKey: ["wallet", userId] });
      qc.invalidateQueries({ queryKey: ["misiones", userId] });
    },
    onError: (e: Error, misionId) => {
      if (e.message?.includes("espera_mision_pendiente")) {
        // La cuenta atrás sigue en marcha en el servidor: no se reinicia.
        setWaiting((w) => ({ ...w, [misionId]: true }));
        toast.error(t("Itxaron segundo batzuk eta saiatu berriro", "Espera unos segundos y vuelve a intentarlo"));
        return;
      }
      if (e.message?.includes("espera_mision")) {
        // El servidor no tenía el inicio: se registra y la cuenta atrás se alinea con él.
        void supabase.rpc("start_mision", { _mision_id: misionId }).then(({ error: se }) => {
          if (!se) window.localStorage.setItem(`bzg-mision-wait-${misionId}`, String(Date.now()));
          setTick((n) => n + 1);
        });
        setWaiting((w) => ({ ...w, [misionId]: true }));
        toast.error(t("Itxaron pixka bat eta saiatu berriro", "Espera un poco y vuelve a intentarlo"));
        return;
      }
      toast.error(e.message ?? t("Ezin izan da eskatu", "No se pudo reclamar"));
    },
  });

  useEffect(() => {
    const tutorial = (misiones.data ?? []).find(
      ({ mision }) => mision.id === TUTORIAL_MISSION_ID,
    );
    // Se reclama al terminar el tutorial (evento). El servidor impide reclamarla dos veces.
    const claimCompletedTutorial = () => {
      if (tutorial && !tutorial.claimed && !claimMut.isPending) {
        claimMut.mutate(TUTORIAL_MISSION_ID);
      }
    };
    window.addEventListener(TOUR_COMPLETED_EVENT, claimCompletedTutorial);
    return () => window.removeEventListener(TOUR_COMPLETED_EVENT, claimCompletedTutorial);
  }, [misiones.data, claimMut.isPending]);

  const qrMut = useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await (
        supabase.rpc as unknown as (
          f: string,
          a: Record<string, unknown>,
        ) => Promise<{ data: number | null; error: { message: string } | null }>
      )("claim_qr", { _codigo: code });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_data, code) => {
      const codigo = code.trim().toLowerCase();
      toast.success(codigo === "olentzero"
        ? t("Olentzeroren gutunazala lortuta! Ireki zure taldean: 2 arrunt eta 1 arraro.", "¡Sobre de Olentzero conseguido! Ábrelo en Mi equipo: 2 comunes y 1 rara.")
        : codigo === "inocente"
        ? t("Inozentzen gutunazala lortuta! Ireki zure taldean.", "¡Sobre de los Inocentes conseguido! Ábrelo en Mi equipo.")
        : t("PREMIUM gutunazala lortuta!", "¡Sobre PREMIUM conseguido!"));
      setCodigo("");
      qc.invalidateQueries({ queryKey: ["wallet", userId] });
      qc.invalidateQueries({ queryKey: ["misiones", userId] });
    },
    onError: (e: Error) => {
      const wait = e.message.match(/espera_codigo:(\d+)/);
      if (wait) {
        const total = Number(wait[1]);
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const sec = total % 60;
        const x = `${h}h ${m}min ${sec}s`;
        toast.error(
          t(`${x} falta hurrengo kodea trukatu ahal izateko`, `Falta ${x} para poder canjear el siguiente código`),
        );
        return;
      }
      toast.error(
        e.message.includes("canjeado")
          ? t("Kode hau trukatu duzu jada", "Ya has canjeado este código")
          : e.message.includes("caducado")
            ? t("Kode hau iraungita dago", "Este código ha caducado")
            : e.message.includes("aún no activo")
              ? t("Kode hau ez dago aktibo oraindik", "Este código todavía no está activo")
            : t("Kodea ez da baliozkoa", "Código no válido"),
      );
    },
  });

  // Auto-canjea cuando se llega desde el QR del pabellón
  useEffect(() => {
    if (initialQr) {
      qrMut.mutate(initialQr);
      navigate({ to: "/misiones", search: { qr: undefined }, replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQr]);

  const normales = (misiones.data ?? []).filter((m) => m.mision.tipo_sobre !== "premium");
  const premium = (misiones.data ?? []).filter((m) => m.mision.tipo_sobre === "premium");

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <BackButton />

      <header>
        <h1 className="font-display text-3xl leading-none">{t("Misioak", "Misiones")}</h1>
        <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">
          {t("Lortu gutunazalak eta handitu zure taldea", "Consigue sobres y amplía tu equipo")}
        </p>
      </header>

      {/* QR premium */}
      <section className="rounded-2xl border-2 border-[color:var(--gold,#d4a017)]/60 bg-card p-4">
        <h2 className="flex items-center gap-2 font-display text-lg">
          <QrCode className="h-5 w-5 text-[color:var(--gold,#d4a017)]" />{" "}
          {t("PREMIUM gutunazala QRarekin", "Sobre PREMIUM con QR")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            "Eskaneatu pabiloiko hormako QR kodea partida batean, edo idatzi kodea hemen. Premium gutunazalak jokalari arraro edo legendario bat du ziur.",
            "Escanea el código QR de la pared del pabellón durante un partido, o escribe aquí el código. El sobre premium lleva un jugador raro o legendario asegurado.",
          )}
        </p>
        <div className="mt-3 flex gap-2">
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            placeholder="BZG-PARTIDO-2025"
            className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={() => codigo.trim() && qrMut.mutate(codigo.trim())}
            disabled={qrMut.isPending}
            className="shrink-0 rounded-lg bg-[color:var(--gold,#d4a017)] px-3 py-2 text-sm font-bold text-black disabled:opacity-50"
          >
            {t("Trukatu", "Canjear")}
          </button>
        </div>
        {premium.map(({ mision, claimed }) => (
          <p key={mision.id} className="mt-2 text-xs text-muted-foreground">
            {claimed ? t("✅ Trukatuta: ", "✅ Ya canjeado: ") : "🎯 "}{" "}
            {t("Animatu pabiloian", "Ánimo en el pabellón")}
          </p>
        ))}
      </section>

      {/* Misiones normales */}
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg">
          <Trophy className="h-5 w-5 text-[color:var(--gold,#d4a017)]" />{" "}
          {t("Klubaren misioak", "Misiones del club")}
        </h2>
        <ul className="space-y-2">
          {normales.map(({ mision, claimed }) => {
            const copy = missionCopy[mision.id];
            const isTutorial = mision.id === TUTORIAL_MISSION_ID;
            const actionLabel = isTutorial
              ? t("Tutoriala ikusi", "Ver tutorial")
              : t("Webgunea bisitatu", "Visitar web");

            return (
              <li key={mision.id} className="rounded-lg border border-border p-3">
                <div className="text-sm font-semibold">
                  {mision.semanal && (
                    <span className="mr-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                      {t("Astekoa", "Semanal")}
                    </span>
                  )}
                  {copy ? t(copy.title[0], copy.title[1]) : mision.nombre}
                </div>
                <div className="mt-1 text-xs leading-5 text-muted-foreground">
                  {copy ? t(copy.description[0], copy.description[1]) : mision.descripcion}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                    <Package className="h-3.5 w-3.5" /> +{mision.recompensa_sobres}
                  </span>
                  {claimed ? (
                    <span className="text-xs font-bold text-muted-foreground">
                      {t("Eginda", "Hecha")}
                    </span>
                  ) : isTutorial ? (
                    <Button type="button" size="sm" variant="secondary" onClick={openGuidedTour}>
                      <BookOpen aria-hidden /> {actionLabel}
                    </Button>
                  ) : !copy?.url && !mision.enlace ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={claimMut.isPending}
                      onClick={() => claimMut.mutate(mision.id)}
                    >
                      {t("Osatu", "Completar")}
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="secondary">
                      <a
                        href={copy?.url ?? mision.enlace ?? undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          const wait = mision.espera_segundos ?? 0;
                          if (wait <= 0) return claimMut.mutate(mision.id);
                          const start = waitStart(mision.id);
                          if (start) {
                            e.preventDefault();
                            if (Date.now() - start >= wait * 1000 && !claimMut.isPending) {
                              claimMut.mutate(mision.id);
                            }
                            return;
                          }
                          window.localStorage.setItem(waitKey(mision.id), String(Date.now()));
                          startServerWait(mision.id);
                          setWaiting((w) => ({ ...w, [mision.id]: true }));
                        }}
                      >
                        {(() => {
                          const wait = mision.espera_segundos ?? 0;
                          const start = wait > 0 ? waitStart(mision.id) : null;
                          if (!start) return actionLabel;
                          const left = Math.ceil((wait * 1000 - (Date.now() - start)) / 1000);
                          return left > 0
                            ? t(`Itxaron ${left}s…`, `Espera ${left}s…`)
                            : t("Eskatu saria", "Reclamar premio");
                        })()}{" "}
                        <ExternalLink aria-hidden />
                      </a>
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <Link
        to="/plantilla"
        className="block rounded-xl bg-primary py-3 text-center font-display text-lg text-primary-foreground"
      >
        {t("Joan nire taldera", "Ir a mi equipo")}
      </Link>
    </div>
  );
}

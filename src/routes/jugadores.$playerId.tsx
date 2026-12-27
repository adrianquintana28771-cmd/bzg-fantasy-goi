import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useId, useMemo, useState } from "react";
import { useDisplayPoints } from "@/hooks/use-display-points";
import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { CategoryBadge } from "@/components/fantasy-ui";
import { JornadaBar, useCalendarJornadas, type JornadaSel } from "@/components/jornada-bar";
import {
  POSITION_LABEL,
  POSITION_LABEL_EU,
  ESTADO_LABEL,
  ESTADO_LABEL_EU,
  type PlayerEstado,
  type Category,
} from "@/lib/fantasy/types";
import { useT, useTd, useLang } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { DISPLAY_BONUS, fetchAllRows, fetchPoolPlayer, fetchTeams, round2, type Tramo } from "@/lib/club-data";
import { buildPlayerChartRows, type PlayerChartRow } from "@/lib/player-chart";
import { useCardImages, usePhotoSource } from "@/lib/card-images";
import { usePlayerPresentation } from "@/lib/inocentes-context";
import { auditPlayer, type AuditType } from "@/lib/score-audit";
import { fetchBonusByMatch } from "@/lib/score-audit-data";
import { ChristmasHat } from "@/components/christmas-hat";
import { PlayerPhotoBackground } from "@/components/player-photo-background";

const ESTADO_COLOR: Record<PlayerEstado, string> = {
  disponible: "var(--color-primary)",
  dudoso: "var(--color-chart-doubtful)",
  no_disponible: "var(--color-chart-unavailable)",
};

export const Route = createFileRoute("/jugadores/$playerId")({
  head: ({ params }) => {
    const title = "Ficha de jugador/a | BZG Fantasy Eskubaloia";
    const description =
      "Estadísticas de balonmano y puntuación fantasy por jornada de este jugador o jugadora del club BZG Etxebarri.";
    const url = `https://bzg-fantasy-goi.lovable.app/jugadores/${params.playerId}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: Jugador,
});

type ActionRow = {
  jornada: number;
  action_id: string;
  nombre: string;
  puntos: number;
  cantidad: number;
  orden: number;
  tramos?: Tramo[] | null;
  pts: number;
  pct?: number;
};
type JStat = { jornada: number; puntos: number; estado: PlayerEstado };

function Jugador() {
  const { name, nameChanged } = usePlayerPresentation();
  const displayPts = useDisplayPoints();
  const t = useT();
  const { lang } = useLang();
  const cardImages = useCardImages();
  const POS_LABEL = lang === "eu" ? POSITION_LABEL_EU : POSITION_LABEL;
  const EST_LABEL = lang === "eu" ? ESTADO_LABEL_EU : ESTADO_LABEL;
  const { playerId } = Route.useParams();
  const q = useQuery({
    queryKey: ["jugador-real", playerId],
    queryFn: async () => {
      const player = await fetchPoolPlayer(playerId);
      if (!player) return null;
      const [teams, calendar, matches, availabilityHistory] = await Promise.all([
        fetchTeams(),
        fetchAllRows((from, to) => supabase.from("jornadas").select("numero,is_active,is_locked, club_seasons!inner(is_active)").eq("club_seasons.is_active", true).order("numero").range(from, to)),
        player.team_id
          ? fetchAllRows((from, to) => supabase.from("club_matches").select("jornada,rival").eq("team_id", player.team_id ?? "").order("jornada").order("id").range(from, to))
          : Promise.resolve([]),
        player.club_player_id
          ? supabase.rpc("player_availability_history", { _club_player_id: player.club_player_id }).then(({ data, error }) => {
              if (error) throw error;
              return data ?? [];
            })
          : Promise.resolve([]),
      ]);
      const team = teams.find((t) => t.id === player.team_id) ?? null;
      const { data: st, error: e1 } = await supabase
        .from("player_jornada_stats")
        .select("jornada_numero,puntos,estado")
        .eq("player_id", playerId)
        .order("jornada_numero");
      if (e1) throw e1;
      let actions: ActionRow[] = [];
      let playedJornadas: number[] = [];
      if (player.club_player_id) {
        const { data, error } = await supabase
          .from("club_match_actions")
          .select("cantidad,action_id,match_id,club_matches!inner(jornada,club_seasons!inner(is_active)),club_action_types(nombre,puntos,orden,activo,tramos)")
          .eq("player_id", player.club_player_id)
          .eq("club_matches.club_seasons.is_active", true);
        if (error) throw error;
        type Row = {
          cantidad: number;
          action_id: string;
          match_id: string;
          club_matches: { jornada: number } | null;
          club_action_types: {
            nombre: string;
            puntos: number;
            orden: number;
            activo: boolean;
            tramos: Tramo[] | null;
          } | null;
        };
        const rows = (data ?? []) as unknown as Row[];
        const { data: playedRows, error: playedError } = await supabase
          .from("club_match_players")
          .select("match_id,club_matches(jornada)")
          .eq("player_id", player.club_player_id)
          .eq("jugado", true);
        if (playedError) throw playedError;
        playedJornadas = [...new Set([
          ...rows.map(r => r.club_matches?.jornada ?? 0),
          ...(playedRows ?? []).map(r => r.club_matches?.jornada ?? 0),
        ])].filter(j => j > 0);
        const matchIds = [...new Set([...rows.map(r => r.match_id), ...(playedRows ?? []).map(r => r.match_id)])];
        const { data: config, error: configError } = await supabase.from("club_action_types").select("id,nombre,puntos,activo,solo_portero,tramos,orden");
        if (configError) throw configError;
        const types = (config ?? []).map(t => ({ ...t, puntos: Number(t.puntos), tramos: t.tramos as Tramo[] | null }));
        const allActions = [];
        if (matchIds.length) {
          for (let offset = 0; ; offset += 1000) {
            const { data: page, error: pageError } = await supabase.from("club_match_actions").select("match_id,player_id,action_id,cantidad").in("match_id", matchIds).order("id").range(offset, offset + 999);
            if (pageError) throw pageError;
            allActions.push(...(page ?? []));
            if ((page?.length ?? 0) < 1000) break;
          }
        }
        const played = new Set((playedRows ?? []).map((r) => r.match_id));
        const bonusByMatch = played.size ? await fetchBonusByMatch() : new Map();
        const result = auditPlayer(
          player.club_player_id,
          allActions,
          types as AuditType[],
          played,
          bonusByMatch,
        );
        const jornadas = new Map(rows.map(r => [r.match_id, r.club_matches?.jornada ?? 0]));
        for (const r of (playedRows ?? []) as unknown as { match_id: string; club_matches: { jornada: number } | null }[])
          if (!jornadas.has(r.match_id)) jornadas.set(r.match_id, r.club_matches?.jornada ?? 0);
        actions = result.lines.map(line => {
          const type = types.find(t => t.id === line.actionId);
          const esPct = line.rule === "percentage" || line.rule === "result";
          return {
            jornada: jornadas.get(line.match) ?? 0,
            action_id: line.actionId,
            nombre: line.action,
            puntos: type?.puntos ?? 0,
            orden: type?.orden ?? 0,
            cantidad: esPct ? 1 : Number(line.quantity),
            pts: line.points,
            ...(esPct ? { pct: Number.parseFloat(line.quantity) } : {}),
          };
        });
      }
      const stats: JStat[] = (st ?? []).map((r) => ({
        jornada: r.jornada_numero,
        puntos: Number(r.puntos),
        estado: r.estado as PlayerEstado,
      }));
      // Ajuste solo visual (no guardado) para la lesión de cruzado
      if (player.id === DISPLAY_BONUS.poolId) {
        const b = DISPLAY_BONUS;
        const s = stats.find((x) => x.jornada === b.jornada);
        if (s) s.puntos = round2(s.puntos + b.puntos);
        else stats.push({ jornada: b.jornada, puntos: b.puntos, estado: "no_disponible" });
        stats.sort((a, c) => a.jornada - c.jornada);
        actions = [...actions, { jornada: b.jornada, action_id: "cruzado", nombre: b.label, puntos: b.puntos, cantidad: 1, orden: 9999, pts: b.puntos }];
      }
      const chartRows = buildPlayerChartRows(calendar, matches, stats, playedJornadas, player.club?.estado ?? player.estado, availabilityHistory);
      return { player, team, stats, actions, chartRows };
    },
  });

  const { src: photo, onError: photoError } = usePhotoSource(cardImages.data, q.data?.player.club_player_id, "normal");

  if (q.isLoading)
    return <p className="p-10 text-center text-sm text-muted-foreground">{t("Kargatzen…", "Cargando…")}</p>;
  if (!q.data)
    return (
      <div className="mx-auto max-w-2xl p-10 text-center">
        <h1 className="font-display text-3xl">{t("Jokalaria ez da aurkitu", "Jugador/a no encontrado/a")}</h1>
        <Link to="/equipos" className="mt-4 inline-block text-primary hover:underline">
          {t("Atzera", "Volver")}
        </Link>
      </div>
    );

  const { player, team, stats, actions } = q.data;
  const estado = (player.club?.estado ?? player.estado) as PlayerEstado;
  const dorsal = player.club?.dorsal;
  const total = round2(stats.reduce((a, s) => a + s.puntos, 0));
  const media = stats.length ? round2(total / stats.length) : 0;
  // Foto principal = imagen de rareza común (player_card_images, rareza "normal").

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {team ? (
        <Link
          to="/equipos/$teamId"
          params={{ teamId: team.id }}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {team.nombre}
        </Link>
      ) : (
        <Link
          to="/equipos"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {t("Taldeak", "Equipos")}
        </Link>
      )}

      <div
        className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6"
        style={{ background: "var(--gradient-card)" }}
      >
        <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary/70 shadow-elevated">
          <PlayerPhotoBackground />
          {photo && (
            <>
              <img
                src={photo}
                onError={photoError}
                alt={name(player.club_player_id ?? player.id, `${player.club?.nombre ?? player.nombre} ${player.club?.apellido1 ?? ""}`.trim())}
                className="relative h-full w-full translate-y-[6%] object-cover object-top"
                loading="eager"
              />
            </>
          )}
          {photo && <ChristmasHat className="left-1/2 -top-[10%] ml-px w-[55%] -translate-x-[65%]" />}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent p-3">
            <EstadoBadge estado={estado} />
            {dorsal != null && (
              <span className="rounded bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-white">#{dorsal}</span>
            )}
          </div>
        </div>
        <EstadoEditor clubPlayerId={player.club_player_id} estado={estado} onDone={() => q.refetch()} />

        <div className="mt-4 text-center">
          <h1 translate="no" className="font-display text-2xl leading-tight sm:text-3xl">
            {name(player.club_player_id ?? player.id, player.club?.nombre ?? player.nombre)}
          </h1>
          {!nameChanged(player.club_player_id ?? player.id) && (player.club?.apellido1 || player.club?.apellido2) && (
            <p translate="no" className="text-sm text-muted-foreground">
              {[player.club?.apellido1, player.club?.apellido2].filter(Boolean).join(" ")}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs">
            {team && <CategoryBadge category={team.categoria as Category} />}
            <span className="rounded bg-primary/15 px-2 py-0.5 font-medium text-primary">
              {POS_LABEL[player.posicion as keyof typeof POS_LABEL] ?? player.posicion}
            </span>
            {team && <span className="rounded bg-secondary px-2 py-0.5 text-muted-foreground">{team.nombre}</span>}
            <span className="rounded bg-[color:var(--gold,#d4a017)]/20 px-2 py-0.5 font-bold text-foreground">
              {displayPts(total)} pts
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <MiniStat label={t("Jardunaldiak", "Jornadas")} value={stats.length} />
          <MiniStat label={t("Batez bestekoa", "Media")} value={displayPts(media)} />
          <MiniStat label={t("Guztira", "Total")} value={displayPts(total)} />
        </div>
      </div>

      <Desempeno stats={stats} actions={actions} />

      <JornadasChart rows={q.data.chartRows} />

      <p className="mt-4 text-xs text-muted-foreground">
        🔒 {t("Adingabeen datu pertsonalak babestuta daude.", "Los datos personales de menores están protegidos.")}
      </p>
    </div>
  );
}

function Desempeno({ stats, actions }: { stats: JStat[]; actions: ActionRow[] }) {
  const displayPts = useDisplayPoints();
  const t = useT();
  const td = useTd();
  const { data: calendar = [] } = useCalendarJornadas();
  const jornadas = useMemo(
    () =>
      Array.from(new Set([...calendar, ...stats.map((s) => s.jornada), ...actions.map((a) => a.jornada)])).sort(
        (a, b) => a - b,
      ),
    [calendar, stats, actions],
  );
  const [current, setSel] = useState<JornadaSel>("total");

  const ptsFor = (j: number) => stats.find((s) => s.jornada === j)?.puntos ?? 0;
  const estadoFor = (j: number) => stats.find((s) => s.jornada === j)?.estado ?? "disponible";

  const filtered = current === "total" || current === "media" ? actions : actions.filter((a) => a.jornada === current);
  const grouped = new Map<
    string,
    {
      action_id: string;
      nombre: string;
      puntos: number;
      cantidad: number;
      orden: number;
      pts: number;
      pcts: number[];
    }
  >();
  for (const a of filtered) {
    const g = grouped.get(a.action_id) ?? {
      action_id: a.action_id,
      nombre: a.nombre,
      puntos: a.puntos,
      cantidad: 0,
      orden: a.orden,
      pts: 0,
      pcts: [],
    };
    g.cantidad += a.cantidad;
    g.pts = round2(g.pts + a.pts);
    if (a.pct != null) g.pcts.push(a.pct);
    grouped.set(a.action_id, g);
  }
  const rows = [...grouped.values()].filter((r) => r.cantidad > 0).sort((a, b) => a.orden - b.orden);
  const totalPts = current === "total" || current === "media" ? round2(stats.reduce((a, s) => a + s.puntos, 0)) : round2(ptsFor(current));
  const rowPts = (r: { pts: number }) => r.pts;
  const noDisp = current !== "total" && current !== "media" && estadoFor(current) === "no_disponible";

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <h2 className="px-5 pt-5 font-display text-xl">{t("Jardunaldiko errendimendua", "Desempeño por jornada")}</h2>
      {jornadas.length === 0 ? (
        <p className="px-5 pb-5 pt-2 text-sm text-muted-foreground">
          {t("Oraindik ez du jardunaldirik jokatu.", "Aún no ha jugado ninguna jornada.")}
        </p>
      ) : (
        <>
          <div className="mt-3 px-5">
            <JornadaBar
              jornadas={jornadas}
              value={current}
              onChange={setSel}
              extra={(j) =>
                j !== "total" && j !== "media" && stats.some((s) => s.jornada === j) ? (
                  <div
                    className="mx-auto mt-1 h-1 w-6 rounded-full"
                    style={{ background: ESTADO_COLOR[estadoFor(j)] }}
                  />
                ) : null
              }
            />
          </div>

          <div className="border-t border-border px-5 py-3 text-center font-display text-lg">
            {current === "total"
              ? t("Jardunaldi guztiak", "Todas las jornadas")
              : `${t("Jardunaldia", "Jornada")} ${current}`}
          </div>
          <div className="grid grid-cols-[4rem_1fr_4rem] border-t border-border bg-secondary/60 px-5 py-2 text-[11px] uppercase tracking-wide text-muted-foreground">
            <span>{t("Kop.", "Cantidad")}</span>
            <span className="text-center">{t("Estatistika", "Estadística")}</span>
            <span className="text-right">{t("Puntuak", "Puntos")}</span>
          </div>
          {noDisp && (
            <p className="border-t border-border px-5 py-3 text-sm text-destructive">
              {t("Jardunaldi honetan ez eskuragarri: 0 puntu.", "No disponible esta jornada: puntúa 0.")}
            </p>
          )}
          {rows.length === 0 && !noDisp && (
            <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
              {t("Ez dago ekintzarik erregistratuta.", "Sin acciones registradas.")}
            </p>
          )}
          {rows.map((r) => {
            const p = rowPts(r);
            const pctMedia = r.pcts.length
              ? round2(r.pcts.reduce((s, x) => s + x, 0) / r.pcts.length)
              : null;
            return (
              <div
                key={r.nombre}
                className="grid grid-cols-[4rem_1fr_4rem] items-center border-t border-border px-5 py-3"
              >
                <span className="font-display text-lg">{r.cantidad}</span>
                <span className="text-center text-sm font-semibold">
                  {td(r.nombre)}
                  {pctMedia != null && (
                    <span className="ml-1 font-normal text-muted-foreground">
                      ({String(pctMedia.toFixed(2)).replace(".", ",")} %)
                    </span>
                  )}
                </span>
                <span
                  className={`text-right font-display text-lg ${p > 0 ? "text-primary" : p < 0 ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {p > 0 ? `+${p}` : p}
                </span>
              </div>
            );
          })}
          <div className="flex items-center justify-between bg-primary px-5 py-3 text-primary-foreground">
            <span className="text-xs font-bold uppercase tracking-wide">
              {current === "total"
                ? t("Denboraldiko guztira", "Total temporada")
                : t("Jardunaldiko guztira", "Total jornada")}
            </span>
            <span className="font-display text-xl">{displayPts(totalPts)}</span>
          </div>
        </>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg bg-secondary p-2 text-center">
      <div className="font-display text-lg text-foreground">{value}</div>
      <div className="text-[9px] uppercase tracking-wide text-muted-foreground">{label}</div>
    </div>
  );
}

function JornadaBackground({ x, y, width, height, index, rows, gradientId }: {
  x?: number; y?: number; width?: number; height?: number; index?: number;
  rows: PlayerChartRow[]; gradientId: string;
}) {
  const reason = index == null ? null : rows[index]?.reason;
  if (reason !== "unavailable" && reason !== "doubtful") return null;
  return <rect x={x} y={y} width={width} height={height} rx={8} fill={`url(#${gradientId}-${reason})`} />;
}

function JornadasChart({ rows: data }: { rows: PlayerChartRow[] }) {
  const t = useT();
  const { lang } = useLang();
  const gradientId = useId().replace(/:/g, "");
  const EST_LABEL = lang === "eu" ? ESTADO_LABEL_EU : ESTADO_LABEL;
  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="font-display text-xl">{t("Jardunaldiko puntuazioa", "Puntuación por jornada")}</h2>
      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        {(Object.keys(ESTADO_COLOR) as PlayerEstado[]).map((e) => (
          <span key={e} className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ESTADO_COLOR[e] }} />
            {EST_LABEL[e]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border border-border" />
          {t("Taldearen atsedena", "Descanso del equipo")}
        </span>
      </div>
      {data.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {t("Oraindik puntuatutako jardunaldirik ez.", "Sin jornadas puntuadas aún.")}
        </p>
      ) : (
        <div className="mt-4 h-56 w-full" aria-label={t("Jardunaldiko puntuazioa", "Puntuación por jornada")}>
          <ResponsiveContainer>
            <BarChart data={data}>
              <defs>
                {(["unavailable", "doubtful"] as const).map(reason => (
                  <linearGradient key={reason} id={`${gradientId}-${reason}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={reason === "unavailable" ? ESTADO_COLOR.no_disponible : ESTADO_COLOR.dudoso} stopOpacity={0} />
                    <stop offset="25%" stopColor={reason === "unavailable" ? ESTADO_COLOR.no_disponible : ESTADO_COLOR.dudoso} stopOpacity={0.22} />
                    <stop offset="50%" stopColor={reason === "unavailable" ? ESTADO_COLOR.no_disponible : ESTADO_COLOR.dudoso} stopOpacity={0.3} />
                    <stop offset="75%" stopColor={reason === "unavailable" ? ESTADO_COLOR.no_disponible : ESTADO_COLOR.dudoso} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={reason === "unavailable" ? ESTADO_COLOR.no_disponible : ESTADO_COLOR.dudoso} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="jornada" interval={0} tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
              <YAxis stroke="var(--color-muted-foreground)" />
              <Tooltip
                cursor={false}
                filterNull={false}
                content={({ active, payload }) => {
                  const row = payload?.[0]?.payload as PlayerChartRow | undefined;
                  if (!active || !row) return null;
                  const detail = row.reason === "rest" ? t("Taldearen atsedena", "Descanso del equipo")
                    : row.reason === "unavailable" ? EST_LABEL.no_disponible
                    : row.reason === "doubtful" ? EST_LABEL.dudoso
                    : row.reason === "unrecorded" ? t("Parte-hartzerik erregistratu gabe", "Sin participación registrada")
                    : `${row.pts} pts`;
                  return <div className="rounded-lg border border-border bg-card p-3 text-sm text-card-foreground shadow-card">
                    <p className="font-semibold">{row.jornada}</p>
                    <p>{detail}</p>
                  </div>;
                }}
              />
              <Bar dataKey="pts" radius={[6, 6, 0, 0]} background={<JornadaBackground rows={data} gradientId={gradientId} />}>
                {data.map((r, i) => (
                  <Cell key={i} fill={ESTADO_COLOR[r.estado ?? "disponible"]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function EstadoBadge({ estado }: { estado: PlayerEstado }) {
  const { lang } = useLang();
  const EST_LABEL = lang === "eu" ? ESTADO_LABEL_EU : ESTADO_LABEL;
  const style: Record<PlayerEstado, string> = {
    disponible: "bg-primary text-primary-foreground",
    dudoso: "bg-[color:var(--gold,#d4a017)] text-black",
    no_disponible: "bg-destructive text-white",
  };
  return (
    <span className={`rounded-md px-2 py-1 text-[11px] font-bold uppercase tracking-wide shadow ${style[estado]}`}>
      {EST_LABEL[estado]}
    </span>
  );
}

function EstadoEditor({
  clubPlayerId,
  estado,
  onDone,
}: {
  clubPlayerId: string | null;
  estado: PlayerEstado;
  onDone: () => void;
}) {
  const { canManageAll, isAdminMisiones } = useAuth();
  const t = useT();
  const [saving, setSaving] = useState(false);
  if (!(canManageAll || isAdminMisiones) || !clubPlayerId) return null;
  const opts: Array<[PlayerEstado, string]> = [
    ["disponible", t("Eskuragarri", "Disponible")],
    ["dudoso", t("Zalantzazkoa", "Dudoso")],
    ["no_disponible", t("Ez eskuragarri", "No disponible")],
  ];
  const save = async (v: PlayerEstado) => {
    setSaving(true);
    await supabase.rpc("set_player_estado", { _club_player_id: clubPlayerId, _estado: v });
    setSaving(false);
    onDone();
  };
  return (
    <div className="mx-auto mt-3 flex max-w-sm flex-wrap items-center justify-center gap-2 text-sm">
      <span className="text-muted-foreground">{t("Egoera", "Estado")}:</span>
      {opts.map(([v, label]) => (
        <button
          key={v}
          type="button"
          disabled={saving}
          onClick={() => save(v)}
          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
            estado === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

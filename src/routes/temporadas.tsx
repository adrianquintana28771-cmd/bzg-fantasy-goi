import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BackButton } from "@/components/back-button";
import { useT } from "@/lib/i18n";
import { useDisplayPoints } from "@/hooks/use-display-points";
import { usePlayerPresentation } from "@/lib/inocentes-context";

export const Route = createFileRoute("/temporadas")({
  head: () => ({
    meta: [
      { title: "Temporadas anteriores · BZG Fantasy" },
      { name: "description", content: "Equipos, jugadores/as y puntos por jornada de temporadas pasadas." },
      { property: "og:title", content: "Temporadas anteriores · BZG Fantasy" },
      { property: "og:description", content: "Historial de temporadas del BZG Etxebarri en solo lectura." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

type Row = {
  team_id: string; team_nombre: string; club_player_id: string; nombre: string;
  dorsal: number | null; es_entrenador: boolean; jornada: number | null; puntos: number | null;
};

function Page() {
  const { name } = usePlayerPresentation();
  const t = useT();
  const fmt = useDisplayPoints();
  const seasons = useQuery({
    queryKey: ["season-list"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("season_list");
      if (error) throw error;
      return data ?? [];
    },
  });
  const [sel, setSel] = useState("");
  const seasonId = sel || seasons.data?.[0]?.id || "";
  const current = seasons.data?.find((s) => s.id === seasonId);
  const hist = useQuery({
    queryKey: ["season-history", seasonId],
    enabled: !!seasonId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("season_history", { _season_id: seasonId });
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const teams = new Map<string, { nombre: string; players: Map<string, { nombre: string; dorsal: number | null; ent: boolean; pts: Map<number, number> }> }>();
  const jornadas = new Set<number>();
  for (const r of hist.data ?? []) {
    if (!teams.has(r.team_id)) teams.set(r.team_id, { nombre: r.team_nombre, players: new Map() });
    const tm = teams.get(r.team_id)!;
    if (!tm.players.has(r.club_player_id)) tm.players.set(r.club_player_id, { nombre: r.nombre, dorsal: r.dorsal, ent: r.es_entrenador, pts: new Map() });
    if (r.jornada != null) {
      jornadas.add(r.jornada);
      tm.players.get(r.club_player_id)!.pts.set(r.jornada, Number(r.puntos ?? 0));
    }
  }
  const js = [...jornadas].sort((a, b) => a - b);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <BackButton />
      <h1 className="mt-3 font-display text-4xl">{t("Denboraldiak", "Temporadas")}</h1>
      <p className="text-sm text-muted-foreground">{t("Irakurtzeko soilik", "Solo lectura")}</p>
      <label className="mt-4 flex max-w-xs flex-col gap-1 text-sm font-semibold">
        {t("Denboraldia", "Temporada")}
        <select
          className="rounded-md border border-border bg-card px-3 py-2"
          value={seasonId}
          onChange={(e) => setSel(e.target.value)}
        >
          {(seasons.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre} {s.is_active ? `(${t("aktiboa", "activa")})` : ""}
            </option>
          ))}
        </select>
      </label>
      {current?.is_active && (
        <p className="mt-2 text-xs text-muted-foreground">
          {t("Hau da uneko denboraldia.", "Esta es la temporada en curso.")}
        </p>
      )}
      {hist.isLoading && <p className="mt-6 text-muted-foreground">{t("Kargatzen...", "Cargando...")}</p>}
      <div className="mt-6 space-y-6">
        {[...teams.entries()].map(([id, tm]) => (
          <section key={id} className="rounded-xl border border-border bg-card p-4">
            <h2 className="font-display text-2xl" translate="no">{tm.nombre}</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1 pr-3">{t("Jokalaria", "Jugador/a")}</th>
                    {js.map((j) => <th key={j} className="px-1 text-right">J{j}</th>)}
                    <th className="pl-2 text-right">{t("Guztira", "Total")}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...tm.players.entries()].sort((a, b) => Number(a[1].ent) - Number(b[1].ent) || a[1].nombre.localeCompare(b[1].nombre)).map(([pid, p]) => {
                    const total = [...p.pts.values()].reduce((a, b) => a + b, 0);
                    return (
                      <tr key={pid} className="border-t border-border/50">
                        <td className="py-1 pr-3" translate="no">{p.dorsal != null ? `${p.dorsal} · ` : ""}{name(pid, p.nombre)}</td>
                        {js.map((j) => <td key={j} className="px-1 text-right tabular-nums">{p.pts.has(j) ? fmt(p.pts.get(j)) : "–"}</td>)}
                        <td className="pl-2 text-right font-semibold tabular-nums">{fmt(total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BackButton } from "@/components/back-button";
import { AdminGuard } from "@/components/admin-guard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/admin/temporadas")({
  head: () => ({
    meta: [
      { title: "Temporadas · BZG Fantasy" },
      { name: "description", content: "Preparar la temporada siguiente." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <AdminGuard>
      <Page />
    </AdminGuard>
  ),
});

type Insc = { player_id: string; team_id: string; baja: boolean; nombre_mostrado: string | null };
type Player = { id: string; nombre: string; apellido1: string | null; es_entrenador: boolean; activo: boolean };
type Team = { id: string; nombre: string; season_id: string };

function Page() {
  const t = useT();
  const { isSuperAdmin } = useAuth();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const [nombre, setNombre] = useState("27/28");

  const status = useQuery({
    queryKey: ["season-status"],
    enabled: isSuperAdmin,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("season_status");
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  const st = status.data;
  const draftId = st?.draft_id ?? null;

  const data = useQuery({
    queryKey: ["season-draft", draftId, st?.active_id],
    enabled: !!draftId && !!st?.active_id,
    queryFn: async () => {
      const seasonIds = [draftId!, st!.active_id!];
      const { data: teams, error: e1 } = await supabase.from("club_teams").select("id, nombre, season_id").in("season_id", seasonIds).order("nombre");
      if (e1) throw e1;
      const teamIds = (teams ?? []).map((x) => x.id);
      const { data: ins, error: e2 } = await supabase.from("club_player_teams").select("player_id, team_id, baja, nombre_mostrado").in("team_id", teamIds);
      if (e2) throw e2;
      const players: Player[] = [];
      for (let o = 0; ; o += 1000) {
        const { data: ps, error } = await supabase.from("club_players").select("id, nombre, apellido1, es_entrenador, activo").order("nombre").range(o, o + 999);
        if (error) throw error;
        players.push(...(ps ?? []));
        if (!ps || ps.length < 1000) break;
      }
      return { teams: (teams ?? []) as Team[], ins: (ins ?? []) as Insc[], players };
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["season-status"] });
    void qc.invalidateQueries({ queryKey: ["season-draft"] });
    void qc.invalidateQueries({ queryKey: ["season-list"] });
  };
  const onErr = (e: unknown) => setMsg(e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e));

  const prepare = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("admin_prepare_next_season", { _nombre: nombre });
      if (error) throw error;
    },
    onSuccess: () => { setMsg(t("Denboraldia prestatzen", "Temporada en preparación")); refresh(); },
    onError: onErr,
  });
  const setIns = useMutation({
    mutationFn: async (v: { player: string; team: string; baja: boolean }) => {
      const { error } = await supabase.rpc("admin_set_inscription", { _season_id: draftId!, _player_id: v.player, _team_id: v.team, _baja: v.baja });
      if (error) throw error;
    },
    onSuccess: () => { setMsg(t("Gordeta", "Guardado")); refresh(); },
    onError: onErr,
  });
  const close = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("admin_close_season");
      if (error) throw error;
    },
    onSuccess: () => { setMsg(t("Denboraldia itxita", "Temporada cerrada")); refresh(); },
    onError: onErr,
  });
  const activate = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("admin_activate_season");
      if (error) throw error;
    },
    onSuccess: () => { setMsg(t("Denboraldia hasita", "Temporada iniciada")); refresh(); void qc.invalidateQueries(); },
    onError: onErr,
  });

  if (!isSuperAdmin) {
    return <div className="mx-auto max-w-md p-10 text-center text-muted-foreground">{t("super_admin bakarrik", "Solo super_admin")}</div>;
  }

  const draftTeams = (data.data?.teams ?? []).filter((x) => x.season_id === draftId);
  const prevTeams = new Map((data.data?.teams ?? []).filter((x) => x.season_id === st?.active_id).map((x) => [x.id, x.nombre]));
  const prevTeamOf = new Map<string, string>();
  for (const i of data.data?.ins ?? []) if (prevTeams.has(i.team_id)) prevTeamOf.set(i.player_id, prevTeams.get(i.team_id)!);
  const draftIns = (data.data?.ins ?? []).filter((i) => draftTeams.some((d) => d.id === i.team_id));
  const playerById = new Map((data.data?.players ?? []).map((p) => [p.id, p]));
  const inscribed = new Set(draftIns.map((i) => i.player_id));
  const candidates = (data.data?.players ?? []).filter((p) => p.activo && !inscribed.has(p.id));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <BackButton />
      <h1 className="mt-3 font-display text-4xl">{t("Denboraldiak", "Temporadas")}</h1>
      {msg && <p className="mt-3 rounded-md border border-border bg-card p-3 text-sm" role="status">{msg}</p>}

      <section className="mt-6 rounded-xl border border-border bg-card p-4">
        <h2 className="font-display text-2xl">{t("Uneko denboraldia", "Temporada actual")}: <span translate="no">{st?.active_nombre ?? "—"}</span></h2>
        <p className="text-sm text-muted-foreground">
          {t("Egoera", "Estado")}: {st?.active_estado === "cerrada" ? t("itxita", "cerrada") : t("aktiboa", "activa")}
          {st?.ultima_jornada ? ` · ${t("Azken jardunaldia", "Última jornada")}: J${st.ultima_jornada}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {st?.can_close && (
            <Button
              variant="destructive"
              disabled={close.isPending}
              onClick={() => { if (confirm(t("Denboraldia itxi?", "¿Cerrar la temporada? No se podrán jugar más jornadas."))) close.mutate(); }}
            >
              {t("Denboraldia itxi", "Cerrar temporada")}
            </Button>
          )}
          {st?.can_activate && (
            <Button
              disabled={activate.isPending}
              onClick={() => { if (confirm(t("Hurrengo denboraldia hasi?", `¿Iniciar la temporada ${st.draft_nombre}? Revisa antes todos los equipos.`))) activate.mutate(); }}
            >
              {t("Hurrengo denboraldia hasi", "Iniciar temporada siguiente")}
            </Button>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-4">
        <h2 className="font-display text-2xl">{t("Hurrengo denboraldia", "Temporada siguiente")}</h2>
        {!draftId ? (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t("Izena", "Nombre")}
              <input className="rounded-md border border-border bg-background px-3 py-2" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </label>
            <Button disabled={prepare.isPending} onClick={() => prepare.mutate()}>
              {t("Prestatu", "Preparar")}
            </Button>
            <p className="w-full text-xs text-muted-foreground">
              {t(
                "Uneko taldeak eta jokalariak kopiatzen dira; gero bakoitza berrikusi.",
                "Se copian los equipos y jugadores/as actuales en su mismo equipo; después revisa cada uno.",
              )}
            </p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground" translate="no">{st?.draft_nombre}</p>
            {draftTeams.map((tm) => {
              const rows = draftIns.filter((i) => i.team_id === tm.id).sort((a, b) => (playerById.get(a.player_id)?.nombre ?? "").localeCompare(playerById.get(b.player_id)?.nombre ?? ""));
              return (
                <div key={tm.id} className="mt-5">
                  <h3 className="font-semibold" translate="no">{tm.nombre} <span className="text-xs text-muted-foreground">({rows.filter((r) => !r.baja).length})</span></h3>
                  <ul className="mt-2 divide-y divide-border/50">
                    {rows.map((r) => (
                      <InsRow
                        key={r.player_id}
                        name={fullName(playerById.get(r.player_id))}
                        prev={prevTeamOf.get(r.player_id)}
                        teams={draftTeams}
                        ins={r}
                        busy={setIns.isPending}
                        onSave={(team, baja) => setIns.mutate({ player: r.player_id, team, baja })}
                      />
                    ))}
                  </ul>
                </div>
              );
            })}
            <Alta teams={draftTeams} candidates={candidates} busy={setIns.isPending} onSave={(player, team) => setIns.mutate({ player, team, baja: false })} />
          </>
        )}
      </section>
    </div>
  );
}

function fullName(p?: Player) {
  return p ? `${p.nombre} ${p.apellido1 ?? ""}`.trim() : "—";
}

function InsRow({ name, prev, teams, ins, busy, onSave }: { name: string; prev?: string; teams: Team[]; ins: Insc; busy: boolean; onSave: (team: string, baja: boolean) => void }) {
  const t = useT();
  const [team, setTeam] = useState(ins.team_id);
  const [baja, setBaja] = useState(ins.baja);
  const dirty = team !== ins.team_id || baja !== ins.baja;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 sm:flex sm:flex-wrap">
      <div className="min-w-0 sm:flex-1">
        <div className={`truncate text-sm ${ins.baja ? "line-through text-muted-foreground" : ""}`} translate="no">{name}</div>
        {prev && <div className="truncate text-xs text-muted-foreground">{t("Lehen", "Antes")}: <span translate="no">{prev}</span></div>}
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-2">
        <select aria-label={t("Taldea", "Equipo")} className="rounded-md border border-border bg-background px-2 py-1 text-sm" value={team} onChange={(e) => setTeam(e.target.value)}>
          {teams.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select>
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={baja} onChange={(e) => setBaja(e.target.checked)} /> {t("Baja", "Baja")}
        </label>
        <Button size="sm" disabled={!dirty || busy} onClick={() => onSave(team, baja)}>{t("Berretsi", "Confirmar")}</Button>
      </div>
    </li>
  );
}

function Alta({ teams, candidates, busy, onSave }: { teams: Team[]; candidates: Player[]; busy: boolean; onSave: (player: string, team: string) => void }) {
  const t = useT();
  const [player, setPlayer] = useState("");
  const [team, setTeam] = useState("");
  return (
    <div className="mt-6 rounded-lg border border-dashed border-border p-3">
      <h3 className="font-semibold">{t("Alta", "Dar de alta")}</h3>
      <p className="text-xs text-muted-foreground">
        {t("Pertsona berriak lehenik Jokalarien kudeaketan sortu.", "Las personas nuevas se crean antes en Gestión de jugadores/as.")}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <select aria-label={t("Jokalaria", "Jugador/a")} className="rounded-md border border-border bg-background px-2 py-1 text-sm" value={player} onChange={(e) => setPlayer(e.target.value)}>
          <option value="">{t("Aukeratu", "Elige")}</option>
          {candidates.map((p) => <option key={p.id} value={p.id}>{fullName(p)}</option>)}
        </select>
        <select aria-label={t("Taldea", "Equipo")} className="rounded-md border border-border bg-background px-2 py-1 text-sm" value={team} onChange={(e) => setTeam(e.target.value)}>
          <option value="">{t("Aukeratu", "Elige")}</option>
          {teams.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select>
        <Button size="sm" disabled={!player || !team || busy} onClick={() => { onSave(player, team); setPlayer(""); }}>
          {t("Gehitu", "Añadir")}
        </Button>
      </div>
    </div>
  );
}

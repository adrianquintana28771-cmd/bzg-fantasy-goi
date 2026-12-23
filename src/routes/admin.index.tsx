import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Calendar,
  Users,
  ClipboardList,
  Settings,
  FileText,
  ShieldAlert,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BackButton } from "@/components/back-button";
import { AdminGuard } from "@/components/admin-guard";
import { useAuth } from "@/lib/auth-context";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Administración · BZG Fantasy" },
      { name: "description", content: "Panel de administración del club." },
      { property: "og:title", content: "Administración · BZG Fantasy" },
      { property: "og:description", content: "Panel de gestión y auditoría de BZG Fantasy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <AdminGuard allowMisiones>
      <AdminOrMisiones />
    </AdminGuard>
  ),
});

function AdminOrMisiones() {
  const { isStaff } = useAuth();
  return isStaff ? <Admin /> : <MisionesOnly />;
}

function MisionesOnly() {
  const t = useT();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <BackButton />
      <h1 className="mt-6 font-display text-4xl">{t("Administrazio panela", "Panel de administración")}</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Section
          icon={ClipboardList}
          title={t("Misio-kodeak", "Códigos de misión")}
          description={t(
            "Sortu misio-kodeak (4 orduz aktibo) eta ikusi aktiboak.",
            "Crea códigos de misión (activos 4 horas) y consulta los activos.",
          )}
          to="/admin/codigos"
        />
      </div>
    </div>
  );
}

function Admin() {
  const t = useT();
  const { data: counts } = useQuery({
    queryKey: ["admin-counts"],
    queryFn: async () => {
      const count = async (
        table: "club_teams" | "club_players" | "club_matches" | "club_match_actions",
      ) => (await supabase.from(table).select("*", { count: "exact", head: true })).count ?? 0;
      const [teams, players, matches, actions, season] = await Promise.all([
        count("club_teams"),
        count("club_players"),
        count("club_matches"),
        count("club_match_actions"),
        supabase.from("club_seasons").select("nombre").eq("is_active", true).maybeSingle(),
      ]);
      return { teams, players, matches, actions, season: season.data?.nombre ?? "—" };
    },
  });
  const {
    isSuperAdmin,
    isManager,
    isAdmin,
    canManageAll,
  } = useAuth();
  const roleLabel = isSuperAdmin ? "super_admin" : isManager ? "manager" : isAdmin ? "admin" : "";
  const roleDescription = isSuperAdmin
    ? t(
        "Dena kudea dezakezu: arauak, partidak, jokalariak eta estatistikak.",
        "Puedes gestionar todo: reglas, partidos, jugadores/as y estadísticas.",
      )
    : isManager
      ? t(
          "Partiden informazioa edita dezakezu eta jokalariak gehitu edo ezabatu.",
          "Puedes editar la información de partidos y añadir o borrar jugadores/as.",
        )
      : t(
          "Jokalari bakoitzaren errendimendua (estatistikak) edita dezakezu partidetan.",
          "Puedes editar el desempeño (estadísticas) de cada jugador/a en los partidos.",
        );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <BackButton />
      <div className="mt-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm text-warning-foreground">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4" /> {t("Administrazio eremua", "Zona de administración")}
        </div>
        <p className="mt-1 text-xs">
          {t("Uneko rola", "Rol actual")}: <strong>{roleLabel}</strong>. {roleDescription}
        </p>
      </div>

      <h1 className="mt-6 font-display text-4xl">{t("Administrazio panela", "Panel de administración")}</h1>
      <p className="text-sm text-muted-foreground">
        {t(
          "Sartu zure rolak kudeatzen uzten dizun ataletara.",
          "Accede a las secciones que tu rol permite gestionar.",
        )}
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Calendar}
          label={t("Denboraldia", "Temporada")}
          value={1}
          sub={`${t("Aktiboa", "Activa")}: ${counts?.season ?? "—"}`}
        />
        <StatCard icon={Users} label={t("Taldeak", "Equipos")} value={counts?.teams ?? 0} />
        <StatCard icon={Users} label={t("Jokalariak", "Jugadores/as")} value={counts?.players ?? 0} />
        <StatCard
          icon={ClipboardList}
          label={t("Partidak", "Partidos")}
          value={counts?.matches ?? 0}
          sub={`${counts?.actions ?? 0} ${t("ekintza erregistratuta", "acciones registradas")}`}
        />
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {isSuperAdmin && (
          <Section icon={ClipboardList} title={t("Puntuazioen auditoria", "Auditoría de puntuaciones")} description={t("Jardunaldiko puntuak eta haien jatorria.", "Puntos por jornada y su origen.")} to="/admin/auditoria" />
        )}
        {isSuperAdmin && (
          <Section
            icon={ShieldAlert}
            title={t("Hasierako ikusgarritasuna", "Visibilidad de inicio")}
            description={t(
              "Aukeratu zein erabiltzailek ikusten duten jardunaldiko jokalaria, talde nabarmendua eta 8 ideala.",
              "Elige qué usuarios ven el jugador/a de la jornada, el equipo destacado y el 8 ideal.",
            )}
            to="/admin/inicio"
          />
        )}
        {isSuperAdmin && (
          <Section
            icon={Users}
            title={t("Jokalarien eskuragarritasuna", "Disponibilidad de jugadores/as")}
            description={t(
              "Ikusi eta aldatu ez eskuragarri eta zalantzazko jokalariak leku bakarretik.",
              "Consulta y cambia jugadores/as no disponibles y dudosos desde un solo lugar.",
            )}
            to="/admin/disponibilidad"
          />
        )}
        {canManageAll && (
          <Section
            icon={Settings}
            title={t("Puntuazio-irizpideak", "Criterios de puntuación")}
            description={t(
              "Sortu edo editatu ekintza bakoitzaren puntuak. Gordetzean jardunaldi guztiak berriro kalkulatzen dira. super_admin bakarrik.",
              "Crea o edita los puntos de cada acción. Al guardar se recalculan todas las jornadas. Sólo super_admin.",
            )}
            to="/admin/reglas"
          />
        )}
        {canManageAll && (
          <Section
            icon={Users}
            title={t("Jokalarien kudeaketa eta posizioak", "Gestión y posiciones de jugadores/as")}
            description={t(
              "Sortu, editatu edo desaktibatu jokalariak eta kudeatu haien posizioak. Historia eta puntuak gordetzen dira.",
              "Crea, edita o desactiva jugadores/as y gestiona sus posiciones. Se conservan su historial y puntos.",
            )}
            to="/admin/jugadores"
          />
        )}
        {canManageAll && (
          <Section
            icon={ShieldAlert}
            title={t("Pasahitza aldatu", "Cambiar contraseña")}
            description={t(
              "Aukeratu edozein erabiltzaile eta ezarri pasahitz berria.",
              "Selecciona cualquier usuario y establece una nueva contraseña.",
            )}
            to="/admin/password"
          />
        )}
        {canManageAll && (
          <Section
            icon={ClipboardList}
            title={t("Misio-kodeak", "Códigos de misión")}
            description={t(
              "Sortu edo programatu partidetako kodeak. Aktibaziotik 4 orduz balio dute.",
              "Crea o programa códigos para cada partido, válidos 4 horas desde su activación.",
            )}
            to="/admin/codigos"
          />
        )}
        {canManageAll && (
          <Section
            icon={ClipboardList}
            title={t("Misioen kudeaketa", "Gestión de misiones")}
            description={t(
              "Sortu, editatu edo ezabatu misioak, aukerako estekarekin.",
              "Crea, edita o elimina misiones, con enlace opcional.",
            )}
            to="/admin/misiones"
          />
        )}
        {canManageAll && (
          <Section
            icon={ClipboardList}
            title={t("Gutunazalen probabilitateak", "Probabilidades de sobres")}
            description={t(
              "Editatu arrunta, bitxia eta legendarioa agertzeko ehunekoak.",
              "Edita el porcentaje de aparición de común, raro y legendario.",
            )}
            to="/admin/sobres"
          />
        )}
        {canManageAll && (
          <Section
            icon={FileText}
            title={t("Argazkien kudeaketa", "Gestión de fotografías")}
            description={t(
              "Inportatu fotos_jugadores karpeta eta kudeatu fitxen argazkiak.",
              "Importa la carpeta fotos_jugadores y gestiona las fotos de las fichas.",
            )}
            to="/admin/fotos"
          />
        )}
        {canManageAll && (
          <Section
            icon={FileText}
            title={t("Lorpenen kudeaketa", "Gestión de logros")}
            description={t(
              "Gehitu edo ezabatu lorpenak eta igo haien bannerrak.",
              "Añade o elimina logros y sube sus banners.",
            )}
            to="/admin/logros"
          />
        )}
        {isSuperAdmin && (
          <Section
            icon={Calendar}
            title={t("Denboraldiak", "Temporadas")}
            description={t(
              "Prestatu hurrengo denboraldia: taldez aldatu, altak eta bajak.",
              "Prepara la temporada siguiente: cambios de equipo, altas y bajas.",
            )}
            to="/admin/temporadas"
          />
        )}
        {canManageAll && (
          <Section
            icon={Calendar}
            title={t("Partiden iturriak", "Fuentes de partidos")}
            description={t(
              "Federazioko egutegiak: ikusi, editatu, aktibatu edo gehitu iturriak.",
              "Calendarios de la Federación: ver, editar, activar o añadir fuentes.",
            )}
            to="/admin/fuentes"
          />
        )}
      </div>

      {canManageAll && <CloseJornada />}

      {canManageAll && (
        <p className="mt-10 text-sm text-muted-foreground">
          {t("Puntuazio-irizpideak hemen kudeatzen dira:", "Los criterios de puntuación se gestionan en")}{" "}
          <Link to="/admin/reglas" className="text-primary underline">
            {t("Puntuazio-irizpideak", "Criterios de puntuación")}
          </Link>
          .{" "}
          {t(
            "Aldatzean, jokatutako jardunaldi guztiak automatikoki berriro kalkulatzen dira.",
            "Al cambiarlos se recalculan automáticamente todas las jornadas ya jugadas.",
          )}
        </p>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Calendar;
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="mt-2 font-display text-4xl text-foreground">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  description,
  to,
}: {
  icon: typeof FileText;
  title: string;
  description: string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-border bg-card p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-elevated"
    >
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="font-display text-lg">{title}</div>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
    </Link>
  );
}

function CloseJornada() {
  const t = useT();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data: jornada, refetch } = useQuery({
    queryKey: ["admin-jornada-activa"],
    queryFn: async () =>
      (await supabase.from("jornadas").select("id, numero, is_locked, club_seasons!inner(is_active)").eq("club_seasons.is_active", true).eq("is_active", true).order("numero").limit(1).maybeSingle()).data,
  });
  const lockLineups = async () => {
    if (!jornada || jornada.is_locked) return;
    if (!window.confirm(t(`${jornada.numero}. jardunaldiko alineazioak blokeatu?`, `¿Bloquear las alineaciones de la jornada ${jornada.numero}?`))) return;
    setBusy(true);
    const { error } = await supabase.from("jornadas").update({ is_locked: true }).eq("id", jornada.id);
    setBusy(false);
    setMsg(error ? error.message : t("Alineazioak blokeatuta.", "Alineaciones bloqueadas."));
    refetch();
    qc.invalidateQueries();
  };
  const close = async () => {
    if (!jornada) return;
    if (!window.confirm(t(`${jornada.numero}. jardunaldia behin betiko itxi? Ezin da berriro ireki.`, `¿Cerrar definitivamente la jornada ${jornada.numero}? No se podrá reabrir.`))) return;
    setBusy(true);
    const { error } = await supabase.rpc("close_jornada", { _jornada_id: jornada.id });
    setBusy(false);
    setMsg(error ? error.message : t("Jardunaldia itxita eta alineazioak gordeta.", "Jornada cerrada y alineaciones guardadas."));
    refetch();
    qc.invalidateQueries();
  };
  return (
    <div className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="font-display text-lg">{t("Jardunaldia amaitu", "Acabar jornada")}</div>
      <p className="mt-1 text-sm text-muted-foreground">
        {t(
          "Alineazioak itxi: erabiltzaileek ezin dituzte aldatu, baina puntuak ikusten jarraitzen dute. Jardunaldia itxi: argazkia gorde eta hurrengo jardunaldira pasatzen da. Ezin da berriro ireki.",
          "Cerrar alineaciones: los usuarios no pueden modificarlas, pero siguen viendo los puntos. Cerrar jornada: guarda la foto y pasa a la siguiente. No se puede reabrir.",
        )}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!jornada || jornada.is_locked || busy}
          onClick={lockLineups}
          className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          {jornada?.is_locked ? t("Alineazioak blokeatuta", "Alineaciones bloqueadas") : t("Alineazioak itxi", "Cerrar alineaciones")}
        </button>
        <button
          type="button"
          disabled={!jornada || busy}
          onClick={close}
          className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground disabled:opacity-50"
        >
          {jornada ? t(`${jornada.numero}. jardunaldia itxi`, `Cerrar jornada ${jornada.numero}`) : t("Jardunaldi irekirik ez", "Sin jornada abierta")}
        </button>
      </div>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
    </div>
  );
}

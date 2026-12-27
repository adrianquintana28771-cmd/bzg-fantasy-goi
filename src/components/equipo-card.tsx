import { cn } from "@/lib/utils";
import { usePlayerPresentation } from "@/lib/inocentes-context";
import { useDisplayPoints } from "@/hooks/use-display-points";
import { useT } from "@/lib/i18n";
import { usePhotoSource, type CardImages } from "@/lib/card-images";
import { PlayerPhotoBackground } from "@/components/player-photo-background";
import { ChristmasHat } from "@/components/christmas-hat";
import type { Database } from "@/integrations/supabase/types";

export type Posicion = Database["public"]["Enums"]["plantilla_posicion"];
export type Rareza = "normal" | "raro" | "legendario" | "legacy";

export const MAX_USOS = 3;

export const RAREZA_MULT: Record<Rareza, number> = { normal: 1, raro: 1.3, legendario: 1.5, legacy: 2 };
export const RAREZA_LABEL_ES: Record<Rareza, string> = { normal: "Normal", raro: "Raro", legendario: "Legendario", legacy: "Legacy" };
export const RAREZA_LABEL_EU: Record<Rareza, string> = {
  normal: "Normala",
  raro: "Bitxia",
  legendario: "Legendarioa",
  legacy: "Legacy",
};

export const fmtMult = (m: number) => `×${String(m).replace(".", ",")}`;

/** Muestra base de la jornada · multiplicador de rareza → total final (solo visual) */
export function PuntosRareza({
  base,
  rareza,
  className = "",
  baseClass = "text-muted-foreground",
  finalClass = "text-primary",
}: {
  base: number;
  rareza: Rareza;
  className?: string;
  baseClass?: string;
  finalClass?: string;
}) {
  const displayPts = useDisplayPoints();
  const mult = RAREZA_MULT[rareza];
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-1 tabular-nums ${className}`}>
      <span className={baseClass}>{displayPts(base)}</span>
      <span className={`${baseClass} opacity-60`}>·</span>
      <span className={baseClass}>{fmtMult(mult)}</span>
      <span className={`${baseClass} opacity-60`}>→</span>
      <span className={finalClass}>{displayPts(base * mult)} pts</span>
    </span>
  );
}

export const POS_SHORT: Record<Posicion, string> = {
  portero: "PT",
  extremo_izq: "EI",
  extremo_der: "ED",
  lateral_izq: "LI",
  lateral_der: "LD",
  central: "C",
  pivote: "P",
  entrenador: "ENT",
};

export const POS_SHORT_EU: Record<Posicion, string> = {
  portero: "AT",
  extremo_izq: "EH",
  extremo_der: "ES H",
  lateral_izq: "EA",
  lateral_der: "ES A",
  central: "ER",
  pivote: "PI",
  entrenador: "ENT",
};

export interface PoolRow {
  id: string;
  nombre: string;
  posicion: Posicion;
  rating: number;
  rareza: Rareza;
  club_player_id?: string | null;
  team_id?: string | null;
  estado?: "disponible" | "dudoso" | "no_disponible";
  club_teams?: { id?: string; nombre: string; categoria?: string; sexo?: string } | null;
}

/** Foto de la carta: mismo origen para sobres, selector y campo */
export function CardPhoto({
  className = "",
  images,
  pool,
  name,
  hat = true,
}: {
  className?: string;
  images?: CardImages;
  pool?: PoolRow;
  name?: string;
  hat?: boolean;
}) {
  const { src, onError } = usePhotoSource(images, pool?.club_player_id, pool?.rareza ?? "normal");
  const { name: displayName } = usePlayerPresentation();
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <PlayerPhotoBackground />
      {src && <img src={src} onError={onError} loading="lazy" decoding="async" alt={displayName(pool?.club_player_id ?? pool?.id, name ?? "")} className="relative h-full w-full translate-y-[6%] object-cover object-top" />}
      {hat && <ChristmasHat className="left-1/2 -top-[8%] ml-px w-[70%] -translate-x-[62%]" />}
    </div>
  );
}

/** Existing template's right half and its photo aperture, shared by inventory and picker. */
export function EquipoCard({
  pool, images, posiciones, usos, total, puntos, media,
}: {
  pool: PoolRow;
  images?: CardImages;
  posiciones: Posicion[];
  usos?: number;
  total?: number;
  puntos: number;
  media?: number;
}) {
  const displayPts = useDisplayPoints();
  const t = useT();
  const template = images?.templates[pool.rareza];
  const { name: displayName } = usePlayerPresentation();
  const fullName = displayName(pool.club_player_id ?? pool.id, pool.nombre);
  const nombre = fullName.trim().split(/\s+/).slice(0, 2).join(" ");
  return (
    <div className={`relative aspect-[518/763] w-full overflow-hidden [container-type:inline-size] rounded-lg border bg-card ${pool.rareza === "legacy" ? "border-purple-500 ring-2 ring-purple-500" : pool.rareza === "legendario" ? "border-accent ring-2 ring-accent" : pool.rareza === "raro" ? "border-primary ring-2 ring-primary" : "border-border"} text-left text-primary-foreground`}>
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        {template && (
          <img src={template} decoding="async" alt="" className="absolute -left-[112.4%] top-0 h-full w-[218.3%] max-w-none" />
        )}
        <CardPhoto
          images={images}
          pool={pool}
          name={pool.nombre}
          hat={false}
          className="absolute left-[7.7%] top-[15.6%] h-[31.5%] w-[34%] [clip-path:polygon(0_8%,10%_4%,25%_1%,50%_0,75%_1%,90%_4%,100%_8%,100%_79%,50%_100%,0_79%)]"
        />
      </div>
      <ChristmasHat className="left-[24.7%] top-[7%] ml-px w-[23.8%] -translate-x-[62%]" />
      <div translate="no" title={fullName} style={{ fontSize: `min(10cqw, ${Math.round(150 / Math.max(nombre.length, 1) * 10) / 10}cqw)` }} className="absolute inset-x-[7%] top-[4%] overflow-hidden whitespace-nowrap font-semibold leading-tight">{nombre}</div>
      <div className="absolute left-[46%] right-[5%] top-[21%] flex min-w-0 flex-col gap-[1.5cqw] bg-card p-[1cqw] text-card-foreground">
        {pool.club_teams?.nombre && <div translate="no" className="break-words text-[6.5cqw] leading-tight">{pool.club_teams.nombre}</div>}
        <div className="break-words text-[7cqw] uppercase leading-tight">{posiciones.map((p) => t(POS_SHORT_EU[p], POS_SHORT[p])).join(" · ")}</div>
      </div>
      <div className="absolute inset-x-[7%] top-[49%] flex min-w-0 flex-col gap-[1cqw] rounded bg-card/95 p-[2.5cqw] text-[8cqw] leading-tight text-card-foreground">
        <div className="text-[7.5cqw] font-bold uppercase">
          {t(RAREZA_LABEL_EU[pool.rareza], RAREZA_LABEL_ES[pool.rareza])} {fmtMult(RAREZA_MULT[pool.rareza])}
          {(total ?? 0) > 1 && <span className="ml-1">x{total}</span>}
        </div>
        {pool.estado && pool.estado !== "disponible" && (
          <div className={pool.estado === "dudoso" ? "text-warning" : "text-destructive"}>
            {pool.estado === "dudoso" ? t("Zalantzazkoa", "Dudoso") : t("Ez eskuragarri", "No disponible")}
          </div>
        )}
        {usos !== undefined && (
          <div className={cn("text-[7cqw] font-semibold", usos <= 1 ? "text-destructive" : "text-muted-foreground")}>
            {t("Geratzen diren erabilerak", "Usos restantes")}: {usos}/1
          </div>
        )}
        <div className="text-[7cqw] font-semibold">
          <div className="text-muted-foreground">{t("Jardunaldia", "Jornada")}:</div>
          <PuntosRareza base={puntos} rareza={pool.rareza} />
        </div>
        {media !== undefined && (
          <div className="text-[7cqw] text-muted-foreground">
            {t("Batez bestekoa", "Media")}: <span className="font-semibold text-foreground">{displayPts(media)} pts</span>
          </div>
        )}
      </div>
    </div>
  );
}

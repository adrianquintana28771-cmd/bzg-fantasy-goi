import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { signCardImagePaths } from "@/lib/card-images.functions";
import { useAuth } from "@/lib/auth-context";

/** Carpeta del bucket de fichas donde vive la imagen de cada banner: banners/<id del logro>.<ext> */
export const BANNER_FOLDER = "banners";

/** Un logro del catálogo: los añade o elimina Super Admin; la base de datos calcula progreso y los guarda al conseguirlos. */
export type Logro = {
  id: string;
  tipo: string;
  meta: number;
  team_id: string | null;
  titulo_eu: string;
  titulo_es: string;
  descripcion_eu: string;
  descripcion_es: string;
};

/** Reglas que se pueden elegir al añadir un logro: [euskera, castellano]; `meta` indica si la regla admite una cantidad. */
export const TIPOS_LOGRO: { id: string; nombre: [string, string]; meta: boolean }[] = [
  { id: "racha", nombre: ["Jardunaldiak jarraian lerrokatzen", "Jornadas seguidas alineando"], meta: true },
  { id: "fiel", nombre: ["Lerrokatutako jardunaldiak", "Jornadas alineando (no seguidas)"], meta: true },
  { id: "ojeador", nombre: ["Lerrokatutako pertsona desberdinak", "Personas distintas alineadas"], meta: true },
  { id: "puntos", nombre: ["Metatutako puntuak", "Puntos acumulados"], meta: true },
  { id: "top10", nombre: ["Jardunaldiko top 10ean zenbat aldiz", "Veces en el top 10 de una jornada"], meta: true },
  { id: "equipo", nombre: ["Talde bateko jokalari guztiak lerrokatu", "Alinear a toda la plantilla de un equipo"], meta: false },
  { id: "debut", nombre: ["Lehen lerrokadura", "Primera alineación"], meta: false },
  { id: "vuelta", nombre: ["Itzulera 3 jardunaldi edo gehiago huts egin ondoren", "Volver tras 3 o más jornadas sin alinear"], meta: false },
  { id: "cantera", nombre: ["Kadete, jubenil eta senior jardunaldi berean", "Cadete, Juvenil y Senior en una jornada"], meta: false },
  { id: "mixto", nombre: ["Jokalari bat eta jokalari emakumezko bat jardunaldi berean", "Un jugador y una jugadora en una jornada"], meta: false },
  { id: "club", nombre: ["Taldeetako lorpen guztiak", "Todos los logros de equipo"], meta: false },
];

export type LogroProgreso = { id: string; progreso: number; meta: number; conseguido: boolean };

/** Un logro conseguido se conserva aunque después baje el progreso (por ejemplo, si entra alguien nuevo en la plantilla). */
export const logroDesbloqueado = (l: LogroProgreso | undefined) => !!l && l.conseguido;

/** Un banner solo se puede poner si el logro está desbloqueado y su imagen ya está subida. */
export function bannerDisponible(id: string, progreso: LogroProgreso[], imagenes: Record<string, string>) {
  return logroDesbloqueado(progreso.find((l) => l.id === id)) && !!imagenes[id];
}

/** Archivo de cada logro (<id>.<ext>) dentro de la carpeta, prefiriendo WebP, luego PNG y después JPG. */
export function bannerFiles(names: string[]): Record<string, string> {
  const rank = (n: string) => (/\.webp$/i.test(n) ? 0 : /\.png$/i.test(n) ? 1 : 2);
  const out: Record<string, string> = {};
  for (const name of names) {
    const id = name.replace(/\.[^.]+$/, "");
    if (!/^[a-z0-9_]+$/.test(id) || !/\.(webp|png|jpe?g|avif)$/i.test(name)) continue;
    const current = out[id];
    if (!current || rank(name) < rank(current)) out[id] = name;
  }
  return out;
}

/** Las imágenes se piden al servidor con sesión iniciada, igual que las fichas: la carpeta no es de lectura pública. */
async function fetchBannerImages() {
  const { files, signed } = await signCardImagePaths({ data: { folders: [BANNER_FOLDER] } });
  const names = files.map((path) => path.slice(BANNER_FOLDER.length + 1));
  const urls: Record<string, string> = {};
  const all: Record<string, string[]> = {};
  for (const name of names) (all[name.replace(/\.[^.]+$/, "")] ??= []).push(`${BANNER_FOLDER}/${name}`);
  for (const [id, name] of Object.entries(bannerFiles(names))) {
    const url = signed[`${BANNER_FOLDER}/${name}`];
    if (url) urls[id] = url;
  }
  return { urls, paths: all };
}

/** id de logro → imagen de su banner (solo los que ya tienen imagen subida). */
export function useBannerImages() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["banner-images", user?.id], enabled: !!user, queryFn: fetchBannerImages, staleTime: 1000 * 60 * 30 });
}

/** user_id → id del logro cuyo banner lleva puesto. */
export function useUserBanners() {
  return useQuery({
    queryKey: ["user-banners"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("user_banners");
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.user_id, r.banner])) as Record<string, string>;
    },
    staleTime: 1000 * 60,
  });
}

/** Catálogo de logros en su orden. */
export function useLogros(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["logros"],
    enabled: enabled && !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("logros")
        .select("id, tipo, meta, team_id, titulo_eu, titulo_es, descripcion_eu, descripcion_es")
        .order("orden")
        .order("id");
      if (error) throw error;
      return (data ?? []) as Logro[];
    },
  });
}

export function useMyLogros(enabled: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-logros", user?.id],
    enabled: enabled && !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_logros");
      if (error) throw error;
      return (data ?? []) as LogroProgreso[];
    },
  });
}

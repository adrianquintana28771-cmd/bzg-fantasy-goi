import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CARD_BUCKET } from "@/lib/card-images";
import { useAuth } from "@/lib/auth-context";

/** Carpeta del bucket de fichas donde vive la imagen de cada banner: banners/<id del logro>.<ext> */
export const BANNER_FOLDER = "banners";

/** Textos [euskera, castellano] de cada logro; las metas y el progreso los calcula la base de datos. */
export const LOGROS: { id: string; titulo: [string, string]; descripcion: [string, string] }[] = [
  { id: "primera_alineacion", titulo: ["Lehen lerrokadura", "Primera alineación"], descripcion: ["Gorde zure lehen lerrokadura.", "Guarda tu primera alineación."] },
  { id: "jornadas_5", titulo: ["5 jardunaldi", "5 jornadas"], descripcion: ["Lerrokatu 5 jardunalditan.", "Alinea en 5 jornadas."] },
  { id: "jornadas_10", titulo: ["10 jardunaldi", "10 jornadas"], descripcion: ["Lerrokatu 10 jardunalditan.", "Alinea en 10 jornadas."] },
  { id: "ganar_jornada", titulo: ["Jardunaldiko txapelduna", "Campeón/a de jornada"], descripcion: ["Izan lehena jardunaldi bateko sailkapenean.", "Queda primero/a en la clasificación de una jornada."] },
  { id: "cartas_50", titulo: ["Bildumazalea", "Coleccionista"], descripcion: ["Lortu 50 karta desberdin.", "Consigue 50 cartas distintas."] },
  { id: "cartas_100", titulo: ["Bildumazale handia", "Gran coleccionista"], descripcion: ["Lortu 100 karta desberdin.", "Consigue 100 cartas distintas."] },
  { id: "legendaria", titulo: ["Kondaira", "Legendaria"], descripcion: ["Lortu karta legendario bat.", "Consigue una carta legendaria."] },
  { id: "misiones_10", titulo: ["Misiolaria", "Misionero/a"], descripcion: ["Osatu 10 misio.", "Completa 10 misiones."] },
  { id: "misiones_25", titulo: ["Misio-maisua", "Maestro/a de misiones"], descripcion: ["Osatu 25 misio.", "Completa 25 misiones."] },
];

export type LogroProgreso = { id: string; progreso: number; meta: number };

export const logroDesbloqueado = (l: LogroProgreso | undefined) => !!l && l.progreso >= l.meta;

/** Un banner solo se puede poner si el logro está desbloqueado y su imagen ya está subida. */
export function bannerDisponible(id: string, progreso: LogroProgreso[], imagenes: Record<string, string>) {
  return logroDesbloqueado(progreso.find((l) => l.id === id)) && !!imagenes[id];
}

/** Archivo de cada logro dentro de la carpeta, prefiriendo WebP, luego PNG y después JPG. */
export function bannerFiles(names: string[]): Record<string, string> {
  const rank = (n: string) => (/\.webp$/i.test(n) ? 0 : /\.png$/i.test(n) ? 1 : 2);
  const out: Record<string, string> = {};
  for (const name of names) {
    const id = name.replace(/\.[^.]+$/, "");
    if (!LOGROS.some((l) => l.id === id) || !/\.(webp|png|jpe?g|avif)$/i.test(name)) continue;
    const current = out[id];
    if (!current || rank(name) < rank(current)) out[id] = name;
  }
  return out;
}

async function fetchBannerImages() {
  const bucket = supabase.storage.from(CARD_BUCKET);
  const { data: files, error } = await bucket.list(BANNER_FOLDER, { limit: 200 });
  if (error) throw error;
  const chosen = bannerFiles((files ?? []).filter((f) => f.id).map((f) => f.name));
  const paths = Object.values(chosen).map((name) => `${BANNER_FOLDER}/${name}`);
  const urls: Record<string, string> = {};
  const all: Record<string, string[]> = {};
  for (const f of files ?? []) if (f.id) (all[f.name.replace(/\.[^.]+$/, "")] ??= []).push(`${BANNER_FOLDER}/${f.name}`);
  if (paths.length) {
    const { data: signed, error: e2 } = await bucket.createSignedUrls(paths, 60 * 60 * 6);
    if (e2) throw e2;
    for (const s of signed ?? []) {
      const id = s.path?.slice(BANNER_FOLDER.length + 1).replace(/\.[^.]+$/, "");
      if (id && s.signedUrl && !s.error) urls[id] = s.signedUrl;
    }
  }
  return { urls, paths: all };
}

/** id de logro → imagen de su banner (solo los que ya tienen imagen subida). */
export function useBannerImages() {
  return useQuery({ queryKey: ["banner-images"], queryFn: fetchBannerImages, staleTime: 1000 * 60 * 30 });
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

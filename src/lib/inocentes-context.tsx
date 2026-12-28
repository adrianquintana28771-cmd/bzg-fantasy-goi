import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/club-data";
import { inocentesChanges, inocentesSchedule, isInocentesExcludedPath, isInocentesDay, presentationName, presentationPhotoId } from "@/lib/inocentes";

type Presentation = {
  now: number | null;
  name: (id: string | null | undefined, original: string) => string;
  nameChanged: (id: string | null | undefined) => boolean;
  photoId: (id: string) => string;
};
const InocentesContext = createContext<Presentation>({
  now: null, name: (_id, original) => original, nameChanged: () => false, photoId: id => id,
});

export function InocentesProvider({ children }: { children: ReactNode }) {
  // Stable first HTML on server and client. One clock for all presentation surfaces.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => {
      clearTimeout(timer);
      const current = Date.now();
      setNow(current);
      timer = setTimeout(sync, 60_000 - (current % 60_000));
    };
    sync();
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  const pathname = useRouterState({ select: state => state.location.pathname });
  const enabled = now !== null && isInocentesDay(now) && !isInocentesExcludedPath(pathname);
  const roster = useQuery({
    queryKey: ["inocentes-presentation-roster"],
    enabled,
    staleTime: Infinity,
    queryFn: async () => {
      const [players, pool] = await Promise.all([
        fetchAllRows((from, to) => supabase.from("club_players").select("id").eq("activo", true).order("id").range(from, to)),
        fetchAllRows((from, to) => supabase.from("player_pool").select("id,club_player_id").order("id").range(from, to)),
      ]);
      return { players, pool };
    },
  });
  const schedule = useMemo(() => inocentesSchedule((roster.data?.players ?? []).map(p => p.id)), [roster.data]);
  const value = useMemo<Presentation>(() => {
    const changes = enabled && now !== null ? inocentesChanges(schedule, now) : [];
    const names = new Set(changes.filter(c => c.field === "name").map(c => c.id));
    const photos = new Set(changes.filter(c => c.field === "photo").map(c => c.id));
    const clubByPool = new Map((roster.data?.pool ?? []).map(p => [p.id, p.club_player_id]));
    const clubId = (id: string) => clubByPool.get(id) ?? id;
    const nameChanged = (id: string | null | undefined) => !!id && names.has(clubId(id));
    return {
      now, nameChanged,
      name: (id, original) => presentationName(original, nameChanged(id)),
      photoId: id => presentationPhotoId(id, photos.has(clubId(id))),
    };
  }, [enabled, now, schedule, roster.data]);
  return <InocentesContext.Provider value={value}>{children}</InocentesContext.Provider>;
}

export function usePlayerPresentation() {
  return useContext(InocentesContext);
}
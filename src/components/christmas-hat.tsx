import { cn } from "@/lib/utils";
import { isInocentesDay } from "@/lib/inocentes";
import { usePlayerPresentation } from "@/lib/inocentes-context";
import hatAsset from "@/assets/gorro-navideno.png.asset.json";

/** 24 dic 00:00 – 6 ene 23:59:59, hora de Madrid. */
export function isChristmasTime(date = new Date()) {
  if (isInocentesDay(date.getTime())) return false;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", month: "numeric", day: "numeric" }).formatToParts(date);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return (month === 12 && day >= 24) || (month === 1 && day <= 6);
}

/** Client-only check so server and browser render the same first HTML.
 *  Re-checks every minute and when the tab regains focus, so the hat appears
 *  and disappears by itself at the period boundaries without reloading. */
export function useChristmasTime() {
  const { now } = usePlayerPresentation();
  return now !== null && isChristmasTime(new Date(now));
}

export function ChristmasHat({ className }: { className?: string }) {
  const on = useChristmasTime();
  if (!on) return null;
  return <img src={hatAsset.url} alt="" aria-hidden="true" decoding="async" className={cn("pointer-events-none absolute z-10 select-none", className)} />;
}

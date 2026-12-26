export { count, duration, firstName } from "../../supabase/functions/_shared/words";

/** 1st, 2nd, 3rd, 11th. */
export function ordinal(n: number): string {
  const ending = n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${ending}`;
}

/** The day in India now, as 2026-12-26. */
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** 2026-12-26 as 26 Dec 2026. */
export const showDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const weekday = (day: string, length: "short" | "long" = "short") =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: length, timeZone: "UTC" });

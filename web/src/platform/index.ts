import { supabase } from "../supabase";
import type { PracticePlatform } from "./practice";
import { remotePlatform } from "./remote";
import type { Platform } from "./types";

/** Set only in the practice version. */
export let practice: PracticePlatform | null = null;

async function choose(): Promise<Platform> {
  if (supabase) {
    return remotePlatform(supabase, import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  }
  // Loaded only when needed, so a build with a server never carries the quiz answers.
  practice = (await import("./practice")).practicePlatform();
  return practice;
}

export const platform = await choose();

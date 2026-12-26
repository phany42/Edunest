import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Null in builds without a server. Those run as a practice version that keeps everything in the browser. */
export const supabase = url && key ? createClient(url, key) : null;

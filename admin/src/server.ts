import { createClient, type PostgrestError } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Null in builds made before EduNest has its own Supabase project. */
export const supabase = url && key ? createClient(url, key) : null;

export function server() {
  if (!supabase) throw new Error("No server is set up");
  return supabase;
}

export type Resource = {
  id: string;
  subject_id: number | null;
  title: string;
  description: string;
  kind: "video" | "pdf" | "notes" | "model_paper" | "website";
  url: string | null;
  body: string | null;
  class_level: string | null;
  board: string | null;
  language: string;
  source_name: string;
  permission_note: string;
  checked_on: string;
  review_by: string | null;
  published: boolean;
};

export type Opportunity = {
  id: string;
  kind: "job" | "internship" | "scholarship";
  title: string;
  organisation: string;
  eligibility: string;
  location: string;
  fee: string;
  deadline: string | null;
  url: string;
  source_name: string;
  checked_on: string;
  published: boolean;
};

export type Subject = { id: number; name: string };

/** Returns the rows, or throws a message an admin can act on. */
export async function rows<T>(query: PromiseLike<{ data: unknown; error: PostgrestError | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(explain(error));
  return data as T;
}

function explain(error: PostgrestError): string {
  if (error.message.includes("Failed to fetch")) return "No connection to the server. Check your internet, then try again.";
  if (error.code === "23514") return "One of the details is not in the right form. Check the lengths, the link and the phone number.";
  if (error.code === "23505") return "That already exists.";
  if (error.code === "23503") return "Something else still uses this, so it cannot be deleted.";
  if (error.code === "42501") return "Only an admin can do this. Sign in again.";
  return error.message;
}

const dates = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const times = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
export const showDate = (value: string) => dates.format(new Date(value));
export const showTime = (value: string) => times.format(new Date(value));

/** Today's date in India, as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

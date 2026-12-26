import { useSyncExternalStore } from "react";

/** Pages live after the # so the site also works from a plain folder, such as inside the Android app. */
const current = () => location.hash.replace(/^#\/?/, "");

function follow(changed: () => void) {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
}

/** The address as parts: #/course/maths-10 is ["course", "maths-10"]. */
export function useRoute(): string[] {
  return useSyncExternalStore(follow, current).split("/");
}

export function go(path: string, replace = false) {
  if (replace) location.replace(`#/${path}`);
  else location.hash = `/${path}`;
}

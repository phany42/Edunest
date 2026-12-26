import { useSyncExternalStore } from "react";
import type { Phrase } from "./content/types";
import { phone } from "./phone";

type Lang = Phrase["lang"];
// The app's own pages cannot speak, so there the phone does it. Some browsers have no speech at all.
const browser = phone || !("speechSynthesis" in window) ? null : window.speechSynthesis;

/** The voice for India if there is one, or any other voice for the language. */
function voiceFor(lang: Lang) {
  const voices = browser?.getVoices() ?? [];
  const named = (start: string) => voices.find((v) => v.lang.replace("_", "-").startsWith(start));
  return named(lang) ?? named(lang.slice(0, 2));
}

/** Whether this device can read the language aloud. Voices can arrive a moment after the page. */
export function useCanSpeak(lang: Lang): boolean {
  return useSyncExternalStore(
    (changed) => {
      addEventListener("phonechange", changed);
      browser?.addEventListener("voiceschanged", changed);
      return () => {
        removeEventListener("phonechange", changed);
        browser?.removeEventListener("voiceschanged", changed);
      };
    },
    () => (phone ? phone.canSpeak(lang) : voiceFor(lang) !== undefined),
  );
}

export function speak({ say, lang }: Phrase) {
  if (phone) return phone.speak(say, lang);
  const words = new SpeechSynthesisUtterance(say);
  words.lang = lang;
  words.voice = voiceFor(lang) ?? null;
  words.rate = 0.9;
  browser?.cancel();
  browser?.speak(words);
}

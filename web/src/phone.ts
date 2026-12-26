import { useSyncExternalStore } from "react";

/**
 * What the EduNest Android app offers to the pages it shows. A normal browser has none of this, because no website
 * may lock other apps.
 */
type PhoneBridge = {
  /** True once the student has allowed EduNest to lock other apps. */
  canLock(): boolean;
  openLockSetup(): void;
  chooseApps(): void;
  chooseCallers(): void;
  /** True when the phone has a face, fingerprint or PIN lock that apps may use. */
  canUnlock(): boolean;
  /** Shows the phone's own check. The answer comes as a "phoneunlock" event with "yes" or "no". */
  askUnlock(): void;
  /** Offers a message to the other apps on the phone, such as WhatsApp. */
  share(text: string): void;
  /** Locks the other apps and silences notifications until stopLearning. */
  startLearning(subject: string): void;
  stopLearning(): void;
};

declare global {
  interface Window {
    EduNestPhone?: PhoneBridge;
  }
}

export const phone = window.EduNestPhone ?? null;

/** Whether lessons can lock other apps. True in a browser, where there is nothing to allow. */
export function useCanLock(): boolean {
  return useSyncExternalStore(
    (changed) => {
      addEventListener("phonechange", changed);
      return () => removeEventListener("phonechange", changed);
    },
    () => phone?.canLock() ?? true,
  );
}

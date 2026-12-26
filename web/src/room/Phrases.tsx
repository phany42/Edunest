import { useState } from "react";
import type { Phrase } from "../content/types";
import { speak, useCanSpeak } from "../speaker";

/** One phrase at a time: hear and read it, say it from memory, then compare. An unsure one comes back at the end. */
export function Phrases({ phrases }: { phrases: Phrase[] }) {
  const [queue, setQueue] = useState(() => phrases.map((_, i) => i));
  const [step, setStep] = useState<"read" | "say" | "check">("read");
  const phrase = phrases[queue[0]];
  const canSpeak = useCanSpeak((phrase ?? phrases[0]).lang);

  function next(again: boolean) {
    const [first, ...rest] = queue;
    setQueue(again ? [...rest, first] : rest);
    setStep("read");
  }

  return (
    <section className="phrases" aria-labelledby="phrases-title">
      <h2 id="phrases-title">Say it aloud</h2>
      {phrase ? (
        <>
          <small>
            Phrase {phrases.length - queue.length + 1} of {phrases.length}
          </small>
          <div className="phrase" aria-live="polite">
            <p>{phrase.means}</p>
            {step !== "say" && (
              <>
                <strong lang={phrase.lang}>{phrase.say}</strong>
                {phrase.sound && <em>{phrase.sound}</em>}
              </>
            )}
          </div>
          <div className="actions">
            {step !== "say" && canSpeak && (
              <button className="outline" onClick={() => speak(phrase)}>
                Listen
              </button>
            )}
            {step === "read" && <button onClick={() => setStep("say")}>Hide it and say it</button>}
            {step === "say" && <button onClick={() => setStep("check")}>Check</button>}
            {step === "check" && (
              <>
                <button className="outline" onClick={() => next(true)}>
                  Again
                </button>
                <button onClick={() => next(false)}>I said it</button>
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <p role="status">You said all {phrases.length} phrases.</p>
          <button className="outline" onClick={() => setQueue(phrases.map((_, i) => i))}>
            Practise once more
          </button>
        </>
      )}
    </section>
  );
}

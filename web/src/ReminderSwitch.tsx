import { useState } from "react";
import { phone } from "./phone";

/** A notification at the same time every day. Only the app can send one. */
export function ReminderSwitch() {
  const [time, setTime] = useState(() => phone?.reminder() ?? "");
  function change(to: string) {
    phone!.setReminder(to);
    setTime(to);
  }
  return (
    <>
      <label className="check">
        <input type="checkbox" checked={time !== ""} onChange={(e) => change(e.target.checked ? "19:00" : "")} />
        Remind me to study every day
      </label>
      {time && (
        <div className="field short">
          <label htmlFor="remind-at">At what time</label>
          {/* Emptying the time does not switch the reminder off. The box above does. */}
          <input id="remind-at" type="time" required value={time} onChange={(e) => e.target.value && change(e.target.value)} />
        </div>
      )}
    </>
  );
}

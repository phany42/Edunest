import type { Opportunity } from "../platform/types";

/** Government jobs that came out on [lastSeen] or later and can still be applied for. All days are Indian days. */
export const newGovernmentJobs = (items: Opportunity[], lastSeen: string, today: string): Opportunity[] =>
  items.filter(
    (o) =>
      o.kind === "job" &&
      o.sector === "government" &&
      o.publishedOn >= lastSeen &&
      o.publishedOn <= today &&
      (!o.deadline || o.deadline >= today),
  );

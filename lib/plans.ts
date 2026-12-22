export const plans = [
  { id: "single", name: "1 tournament", detail: "Create one league or cup. Run it through the final without a time limit." },
  { id: "monthly", name: "1 month", detail: "Create multiple competitions over one calendar month." },
  { id: "yearly", name: "1 year", detail: "Schedule leagues and cups across a full year." },
] as const;

export type Plan = typeof plans[number]["id"];
export type Fees = Record<Plan, number | null>;

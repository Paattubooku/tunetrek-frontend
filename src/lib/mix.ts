import type { MixSummary } from "@/lib/api/queries";

// One accent per mix so a row of Daily Mixes reads as a set, like coloured spines.
const ACCENTS = ["#864bf7", "#f44dab", "#22c55e", "#f59e0b", "#06b6d4", "#ef4444"];
export const mixAccent = (m: Pick<MixSummary, "id" | "kind">) => {
  if (m.kind === "discover") return "#06b6d4";
  if (m.kind === "repeat") return "#f44dab";
  const n = Number(m.id.split("-")[1] ?? 1);
  return ACCENTS[(n - 1) % ACCENTS.length] as string;
};

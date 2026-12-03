const KEY = "tunetrek.recentSearches";

export function recentSearches(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}
export function pushRecentSearch(q: string) {
  const t = q.trim();
  if (t.length < 2) return;
  localStorage.setItem(KEY, JSON.stringify([t, ...recentSearches().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 8)));
}
export function clearRecentSearches() {
  localStorage.removeItem(KEY);
}

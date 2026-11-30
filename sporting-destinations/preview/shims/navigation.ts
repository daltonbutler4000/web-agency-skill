import { useSyncExternalStore } from "react";

const subscribe = (l: () => void) => {
  window.addEventListener("hashchange", l);
  return () => window.removeEventListener("hashchange", l);
};
export const useRoute = () => useSyncExternalStore(subscribe, () => window.location.hash.replace(/^#/, "") || "explore", () => "explore");

export function usePathname(): string {
  const r = useRoute();
  if (r === "explore") return "/";
  if (r.startsWith("d-")) return `/destinations/${r.slice(2)}`;
  return `/${r}`;
}
export function notFound(): never {
  throw new Error("Not found");
}

export type KidTab = "today" | "reward" | "friend";
export type ParentTab = "stars" | "reward" | "records" | "settings";
export type Route = { area: "kid"; tab: KidTab } | { area: "parent"; tab: ParentTab };

const PARENT_TABS: ParentTab[] = ["stars", "reward", "records", "settings"];

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, "");
  if (h.startsWith("parent")) {
    const t = h.split("/")[1] as ParentTab;
    return { area: "parent", tab: PARENT_TABS.includes(t) ? t : "stars" };
  }
  return { area: "kid", tab: h === "reward" || h === "friend" ? h : "today" };
}

export type Go = (hash: string) => void;

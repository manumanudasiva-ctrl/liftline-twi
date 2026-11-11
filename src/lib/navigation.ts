export type PrimaryNavKey = "home" | "plan" | "progress" | "profile";

export function isPrimaryNavActive(key: PrimaryNavKey, pathname: string, username: string) {
  if (key === "home") return pathname === "/feed";
  if (key === "plan") return pathname === "/plan";
  if (key === "progress") return pathname === "/progress" || pathname === "/compare" || pathname === "/insights";
  return pathname === `/u/${username}`;
}


/** "Desktop · Chrome" from a user agent string; enough to tell reports apart. */
export function describeDevice(userAgent?: string | null) {
  if (!userAgent) return null
  const kind = /Mobi|Android|iPhone|iPad/i.test(userAgent)
    ? "Mobile"
    : "Desktop"
  // Order matters: Edge and Opera also say Chrome, Chrome also says Safari.
  const browser = [
    ["Edg", "Edge"],
    ["OPR", "Opera"],
    ["Firefox", "Firefox"],
    ["Chrome", "Chrome"],
    ["Safari", "Safari"],
  ].find(([token]) => userAgent.includes(token))?.[1]
  return browser ? `${kind} · ${browser}` : kind
}

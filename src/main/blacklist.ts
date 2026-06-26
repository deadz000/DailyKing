const DEFAULT_BLACKLIST: string[] = []

let customBlacklist: string[] = []

export function setCustomBlacklist(entries: string[]): void {
  customBlacklist = entries
}

export function getBlacklist(): string[] {
  return [...DEFAULT_BLACKLIST, ...customBlacklist]
}

export function isBlacklisted(appName: string): boolean {
  const name = appName.toLowerCase()
  return getBlacklist().some((entry) => name.includes(entry.toLowerCase()))
}

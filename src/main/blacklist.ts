const DEFAULT_BLACKLIST: string[] = [
  '微信',
  'Weixin',
  'QQ',
  '钉钉',
  'Boss直聘',
  '拉勾',
  'bilibili',
  'B站',
  '抖音',
  '王者荣耀',
  'WeChat',
  'Tencent',
]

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

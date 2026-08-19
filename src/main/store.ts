import _Store from 'electron-store'
import { safeStorage } from 'electron'
import { setCustomBlacklist as syncBlacklistModule } from './blacklist'

const Store = ((_Store as unknown as { default?: typeof _Store }).default ?? _Store) as typeof _Store

interface StoreSchema {
  apiKey: string
  model: string
  apiBaseUrl: string
  apiProtocol: 'openai' | 'anthropic'
  customBlacklist: string[]
  autoStart: boolean
  closeAction: 'ask' | 'minimize' | 'quit'
  workDayStartHour: number
  hasSeenTutorial: boolean
  theme: 'dark' | 'light'
}

const store = new Store<StoreSchema>({
  defaults: {
    apiKey: '',
    model: 'deepseek-chat',
    apiBaseUrl: 'https://api.deepseek.com',
    apiProtocol: 'openai',
    customBlacklist: [],
    autoStart: false,
    closeAction: 'ask',
    workDayStartHour: 8,
    hasSeenTutorial: false,
    theme: 'dark',
  },
})

export function getApiKey(): string {
  const encrypted = store.get('apiKey', '')
  if (!encrypted) return ''
  try {
    if (safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(Buffer.from(encrypted, 'base64'))
    }
  } catch {
    // Fall through
  }
  return encrypted
}

export function setApiKey(key: string): void {
  if (!key) {
    store.set('apiKey', '')
    return
  }
  if (safeStorage.isEncryptionAvailable()) {
    const encrypted = safeStorage.encryptString(key).toString('base64')
    store.set('apiKey', encrypted)
  } else {
    store.set('apiKey', key)
  }
}

export function getModel(): string {
  return store.get('model', 'deepseek-chat')
}

export function setModel(model: string): void {
  store.set('model', model)
}

export function getApiBaseUrl(): string {
  const url = store.get('apiBaseUrl', 'https://api.deepseek.com')
  return url.trim().replace(/\/+$/, '')
}

export function setApiBaseUrl(url: string): void {
  store.set('apiBaseUrl', url.trim().replace(/\/+$/, ''))
}

export function getApiProtocol(): 'openai' | 'anthropic' {
  return store.get('apiProtocol', 'openai')
}

export function setApiProtocol(protocol: 'openai' | 'anthropic'): void {
  store.set('apiProtocol', protocol)
}

export function getCustomBlacklist(): string[] {
  return store.get('customBlacklist', [])
}

export function setCustomBlacklist(entries: string[]): void {
  store.set('customBlacklist', entries)
  syncBlacklistModule(entries)
}

export function getSetting(key: string): unknown {
  switch (key) {
    case 'apiKey':
      return getApiKey() ? '***set***' : ''
    case 'model':
      return getModel()
    case 'apiBaseUrl':
      return getApiBaseUrl()
    case 'apiProtocol':
      return getApiProtocol()
    case 'customBlacklist':
      return getCustomBlacklist()
    case 'autoStart':
      return store.get('autoStart', false)
    case 'closeAction':
      return store.get('closeAction', 'ask')
    case 'workDayStartHour':
      return getWorkDayStartHour()
    case 'hasSeenTutorial':
      return store.get('hasSeenTutorial', false)
    case 'theme':
      return getTheme()
    default:
      return null
  }
}

export function setSetting(key: string, value: unknown): void {
  switch (key) {
    case 'apiKey':
      setApiKey(value as string)
      break
    case 'model':
      setModel(value as string)
      break
    case 'apiBaseUrl':
      setApiBaseUrl(value as string)
      break
    case 'apiProtocol':
      setApiProtocol(value as 'openai' | 'anthropic')
      break
    case 'customBlacklist':
      setCustomBlacklist(value as string[])
      break
    case 'autoStart':
      store.set('autoStart', value as boolean)
      break
    case 'closeAction':
      store.set('closeAction', value as 'ask' | 'minimize' | 'quit')
      break
    case 'workDayStartHour':
      setWorkDayStartHour(value as number)
      break
    case 'hasSeenTutorial':
      store.set('hasSeenTutorial', value as boolean)
      break
    case 'theme':
      setTheme(value as 'dark' | 'light')
      break
  }
}

export function getCloseAction(): 'ask' | 'minimize' | 'quit' {
  return store.get('closeAction', 'ask')
}

export function setCloseAction(action: 'ask' | 'minimize' | 'quit'): void {
  store.set('closeAction', action)
}

export function getWorkDayStartHour(): number {
  return store.get('workDayStartHour', 8)
}

export function setWorkDayStartHour(hour: number): void {
  const clamped = Math.max(0, Math.min(12, Math.round(hour)))
  store.set('workDayStartHour', clamped)
}

export function getTheme(): 'dark' | 'light' {
  return store.get('theme', 'dark')
}

export function setTheme(theme: 'dark' | 'light'): void {
  store.set('theme', theme)
}

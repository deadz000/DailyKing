import _Store from 'electron-store'
import { safeStorage } from 'electron'

const Store = ((_Store as unknown as { default?: typeof _Store }).default ?? _Store) as typeof _Store

interface StoreSchema {
  apiKey: string
  model: string
  customBlacklist: string[]
  autoStart: boolean
}

const store = new Store<StoreSchema>({
  defaults: {
    apiKey: '',
    model: 'deepseek-chat',
    customBlacklist: [],
    autoStart: false,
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

export function getCustomBlacklist(): string[] {
  return store.get('customBlacklist', [])
}

export function setCustomBlacklist(entries: string[]): void {
  store.set('customBlacklist', entries)
}

export function getSetting(key: string): unknown {
  switch (key) {
    case 'apiKey':
      return getApiKey() ? '***set***' : ''
    case 'model':
      return getModel()
    case 'customBlacklist':
      return getCustomBlacklist()
    case 'autoStart':
      return store.get('autoStart', false)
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
    case 'customBlacklist':
      setCustomBlacklist(value as string[])
      break
    case 'autoStart':
      store.set('autoStart', value as boolean)
      break
  }
}

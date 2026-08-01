export const BRAND_STORAGE_KEYS = {
  theme: 'modelgate_theme',
  lastUsername: 'modelgate_last_username',
  authNotice: 'modelgate_auth_notice',
  returnTo: 'modelgate_return_to',
  mockSession: 'modelgate_mock_session',
  changeRequest: 'modelgate_change_request_id',
  chunkReloadAt: 'modelgate_chunk_reload_at',
} as const

export const LEGACY_BRAND_STORAGE_KEYS = {
  theme: 'modelport_theme',
  lastUsername: 'modelport_last_username',
  authNotice: 'modelport_auth_notice',
  returnTo: 'modelport_return_to',
  mockSession: 'modelport_mock_session',
  changeRequest: 'modelport_change_request_id',
  chunkReloadAt: 'modelport_chunk_reload_at',
} as const

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readMigratedStorage(
  storage: StorageLike,
  key: string,
  legacyKey: string,
): string | null {
  const current = storage.getItem(key)
  if (current !== null) return current

  const legacy = storage.getItem(legacyKey)
  if (legacy === null) return null

  storage.setItem(key, legacy)
  storage.removeItem(legacyKey)
  return legacy
}

export function consumeMigratedStorage(
  storage: StorageLike,
  key: string,
  legacyKey: string,
): string {
  const value = readMigratedStorage(storage, key, legacyKey) || ''
  storage.removeItem(key)
  storage.removeItem(legacyKey)
  return value
}

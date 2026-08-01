import { describe, expect, it } from 'vitest'

import { consumeMigratedStorage, readMigratedStorage } from './brand-storage'

function storageFixture(entries: Array<[string, string]> = []) {
  const values = new Map(entries)
  return {
    values,
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  }
}

describe('brand storage migration', () => {
  it('moves a legacy value to the ModelGate key', () => {
    const fixture = storageFixture([['modelport_theme', 'dark']])

    expect(readMigratedStorage(fixture.storage, 'modelgate_theme', 'modelport_theme')).toBe('dark')
    expect(fixture.values.get('modelgate_theme')).toBe('dark')
    expect(fixture.values.has('modelport_theme')).toBe(false)
  })

  it('prefers an existing ModelGate value', () => {
    const fixture = storageFixture([
      ['modelgate_theme', 'system'],
      ['modelport_theme', 'dark'],
    ])

    expect(readMigratedStorage(fixture.storage, 'modelgate_theme', 'modelport_theme')).toBe('system')
    expect(fixture.values.get('modelport_theme')).toBe('dark')
  })

  it('consumes transient session values after migration', () => {
    const fixture = storageFixture([['modelport_auth_notice', 'expired']])

    expect(consumeMigratedStorage(fixture.storage, 'modelgate_auth_notice', 'modelport_auth_notice')).toBe('expired')
    expect(fixture.values.size).toBe(0)
  })
})


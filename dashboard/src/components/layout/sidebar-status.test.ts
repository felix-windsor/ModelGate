import { describe, expect, it } from 'vitest'
import { gatewayProcessStatus } from './sidebar-status'

describe('gateway process status copy', () => {
  it('does not present liveness as provider or routing health', () => {
    expect(gatewayProcessStatus('ok', false)).toEqual({
      kind: 'online',
      label: '网关进程在线',
      title: '存活探针响应正常，仅表示网关进程在线',
    })
  })

  it('distinguishes checking from probe failure', () => {
    expect(gatewayProcessStatus(undefined, false).kind).toBe('checking')
    expect(gatewayProcessStatus(undefined, true).kind).toBe('error')
  })
})

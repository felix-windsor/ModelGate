export function gatewayProcessStatus(livenessStatus: string | undefined, requestFailed: boolean) {
  if (requestFailed || (livenessStatus !== undefined && livenessStatus !== 'ok')) {
    return { kind: 'error' as const, label: '无法确认进程', title: '无法确认网关进程存活状态' }
  }
  if (livenessStatus === 'ok') {
    return { kind: 'online' as const, label: '网关进程在线', title: '存活探针响应正常，仅表示网关进程在线' }
  }
  return { kind: 'checking' as const, label: '正在检查进程', title: '正在检查网关进程存活状态' }
}

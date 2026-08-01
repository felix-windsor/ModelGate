import fs from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@playwright/test'

type EnvMap = Record<string, string>

export interface ModelGateE2EEnv {
  adminUsername: string
  adminPassword: string
  backupAdminUsername: string
  backupAdminPassword: string
  authToken: string
}

export function modelGateEnv(): ModelGateE2EEnv {
  const fileEnv = readEnvFile(process.env.MODELGATE_ENV_FILE || process.env.MODELPORT_ENV_FILE || path.resolve(process.cwd(), '..', '.env'))
  const env = { ...fileEnv, ...process.env }
  const legacy = (name: string) => env[`MODELPORT_${name}`] || ''
  return {
    adminUsername: env.MODELGATE_ADMIN_USERNAME || legacy('ADMIN_USERNAME') || 'admin',
    adminPassword: env.MODELGATE_ADMIN_PASSWORD || legacy('ADMIN_PASSWORD') || '',
    backupAdminUsername: env.MODELGATE_BACKUP_ADMIN_USERNAME || legacy('BACKUP_ADMIN_USERNAME') || '',
    backupAdminPassword: env.MODELGATE_BACKUP_ADMIN_PASSWORD || legacy('BACKUP_ADMIN_PASSWORD') || '',
    authToken: env.MODELGATE_AUTH_TOKEN || legacy('AUTH_TOKEN') || env.ANTHROPIC_AUTH_TOKEN || '',
  }
}

export function requireE2EEnv(): ModelGateE2EEnv {
  const env = modelGateEnv()
  if (!env.adminPassword) {
    throw new Error('MODELGATE_ADMIN_PASSWORD is required for dashboard E2E tests')
  }
  if (!env.authToken) {
    throw new Error('MODELGATE_AUTH_TOKEN or ANTHROPIC_AUTH_TOKEN is required for dashboard E2E tests')
  }
  return env
}

export async function login(page: Page, env = requireE2EEnv()) {
  await page.goto('/login', { waitUntil: 'domcontentloaded' })
  await page.locator('#username').fill(env.adminUsername)
  await page.locator('#password').fill(env.adminPassword)
  await page.getByRole('button', { name: /^登录$/ }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: '运行概览' })).toBeVisible()
}

export async function approvedChangeHeaders(page: Page, change: {
  action: string
  target: string
  payload: unknown
}) {
  const env = requireE2EEnv()
  if (!env.backupAdminUsername || !env.backupAdminPassword) {
    throw new Error('backup administrator credentials are required for high-risk E2E changes')
  }
  const createdResponse = await page.request.post('/admin/governance/change-requests', {
    headers: csrfHeaders(),
    data: { ...change, reason: 'Playwright isolated enterprise acceptance' },
  })
  expect(createdResponse.ok()).toBeTruthy()
  const created = await createdResponse.json() as { id: string }

  await apiLogin(page, env.backupAdminUsername, env.backupAdminPassword)
  const approvalResponse = await page.request.post(
    `/admin/governance/change-requests/${encodeURIComponent(created.id)}/approve`,
    { headers: csrfHeaders() },
  )
  expect(approvalResponse.ok()).toBeTruthy()
  await apiLogin(page, env.adminUsername, env.adminPassword)

  return { ...csrfHeaders(), 'X-ModelGate-Change-Request-Id': created.id }
}

export async function selectApprovedChange(page: Page, change: {
  action: string
  target: string
  payload: unknown
}) {
  const headers = await approvedChangeHeaders(page, change)
  await page.evaluate((changeId) => {
    window.sessionStorage.setItem('modelgate_change_request_id', changeId)
  }, headers['X-ModelGate-Change-Request-Id'])
  return headers
}

async function apiLogin(page: Page, username: string, password: string) {
  const response = await page.request.post('/admin/auth/login', { data: { username, password } })
  expect(response.ok()).toBeTruthy()
}

export function csrfHeaders() {
  return {
    Origin: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5173',
    'X-ModelGate-CSRF': '1',
  }
}

export function dateTimeLocal(timestamp: number): string {
  const date = new Date(timestamp)
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

export async function cleanupE2EUsers(page: Page, prefix = 'e2e_') {
  const keysResponse = await page.request.get('/admin/api-keys')
  if (keysResponse.ok()) {
    const keys = await keysResponse.json() as Array<{ id: string; name: string; username?: string }>
    for (const key of keys) {
      if (!key.name.startsWith(prefix) && !key.username?.startsWith(prefix)) continue
      await page.request.delete(`/admin/api-keys/${encodeURIComponent(key.id)}`, {
        headers: csrfHeaders(),
      }).catch(() => undefined)
    }
  }

  const usersResponse = await page.request.get('/admin/users')
  if (!usersResponse.ok()) return
  const users = await usersResponse.json() as Array<{ id: string; username: string }>
  for (const user of users) {
    if (!user.username.startsWith(prefix)) continue
    await page.request.delete(`/admin/users/${encodeURIComponent(user.id)}`, {
      headers: await approvedChangeHeaders(page, {
        action: 'identity.permission',
        target: `user:${user.id}`,
        payload: { delete: true },
      }),
    }).catch(() => undefined)
  }
}

export async function cleanupE2EProviders(page: Page, prefix = 'e2e_') {
  const providersResponse = await page.request.get('/admin/providers')
  if (!providersResponse.ok()) return
  const providers = await providersResponse.json() as Array<{ id: string }>
  for (const provider of providers) {
    if (!provider.id.startsWith(prefix)) continue
    await page.request.delete(`/admin/providers/${encodeURIComponent(provider.id)}?force=true`, {
      headers: await approvedChangeHeaders(page, {
        action: 'provider.allowlist_change',
        target: `provider:${provider.id}`,
        payload: { delete: true, force: true },
      }),
    }).catch(() => undefined)
  }
}

function readEnvFile(filePath: string): EnvMap {
  if (!fs.existsSync(filePath)) return {}
  const env: EnvMap = {}
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const index = line.indexOf('=')
    if (index < 0) continue
    const key = line.slice(0, index).trim()
    const value = line.slice(index + 1).trim().replace(/^(['"])(.*)\1$/, '$2')
    if (key) env[key] = value
  }
  return env
}

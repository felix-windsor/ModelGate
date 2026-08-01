import fs from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@playwright/test'

type EnvMap = Record<string, string>

export interface ModelPortE2EEnv {
  adminUsername: string
  adminPassword: string
  backupAdminUsername: string
  backupAdminPassword: string
  authToken: string
}

export function modelPortEnv(): ModelPortE2EEnv {
  const fileEnv = readEnvFile(process.env.MODELPORT_ENV_FILE || path.resolve(process.cwd(), '..', '.env'))
  const env = { ...fileEnv, ...process.env }
  return {
    adminUsername: env.MODELGATE_ADMIN_USERNAME || env.MODELPORT_ADMIN_USERNAME || 'admin',
    adminPassword: env.MODELGATE_ADMIN_PASSWORD || env.MODELPORT_ADMIN_PASSWORD || '',
    backupAdminUsername: env.MODELGATE_BACKUP_ADMIN_USERNAME || env.MODELPORT_BACKUP_ADMIN_USERNAME || '',
    backupAdminPassword: env.MODELGATE_BACKUP_ADMIN_PASSWORD || env.MODELPORT_BACKUP_ADMIN_PASSWORD || '',
    authToken: env.MODELGATE_AUTH_TOKEN || env.MODELPORT_AUTH_TOKEN || env.ANTHROPIC_AUTH_TOKEN || '',
  }
}

export function requireE2EEnv(): ModelPortE2EEnv {
  const env = modelPortEnv()
  if (!env.adminPassword) {
    throw new Error('MODELGATE_ADMIN_PASSWORD or MODELPORT_ADMIN_PASSWORD is required for dashboard E2E tests')
  }
  if (!env.authToken) {
    throw new Error('MODELGATE_AUTH_TOKEN, MODELPORT_AUTH_TOKEN, or ANTHROPIC_AUTH_TOKEN is required for dashboard E2E tests')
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

export async function seedFailedGatewayRequest(page: Page) {
  const suffix = Date.now()
  const username = `e2e_log_seed_${suffix}`
  const userInput = {
    username,
    email: `${username}@modelport.local`,
    password: 'e2e-password-12345',
    role: 'user',
    status: 'active',
  }
  const userResponse = await page.request.post('/admin/users', {
    headers: await approvedChangeHeaders(page, {
      action: 'identity.permission',
      target: `user:new:${username}`,
      payload: { username, email: userInput.email, role: 'user', status: 'active' },
    }),
    data: userInput,
  })
  expect(userResponse.ok()).toBeTruthy()
  const user = await userResponse.json() as { id: string }

  const keyResponse = await page.request.post('/admin/api-keys', {
    headers: csrfHeaders(),
    data: { userId: user.id, username, name: `${username}_key` },
  })
  expect(keyResponse.ok()).toBeTruthy()
  const clientKey = await keyResponse.json() as { id: string; key: string }

  try {
    const response = await page.request.post('/v1/messages', {
      headers: { 'x-api-key': clientKey.key },
      data: {
        model: 'deepseek-v4-flash',
        max_tokens: 16,
        messages: [{ role: 'user', content: 'ModelPort isolated E2E ledger seed' }],
      },
    })
    expect(response.status()).toBeGreaterThanOrEqual(500)
    expect(response.status()).toBeLessThan(600)
  } finally {
    await page.request.delete(`/admin/api-keys/${encodeURIComponent(clientKey.id)}`, { headers: csrfHeaders() })
    await page.request.delete(`/admin/users/${encodeURIComponent(user.id)}`, {
      headers: await approvedChangeHeaders(page, {
        action: 'identity.permission',
        target: `user:${user.id}`,
        payload: { delete: true },
      }),
    })
  }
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

  return { ...csrfHeaders(), 'X-ModelPort-Change-Request-Id': created.id }
}

async function apiLogin(page: Page, username: string, password: string) {
  const response = await page.request.post('/admin/auth/login', { data: { username, password } })
  expect(response.ok()).toBeTruthy()
}

export function csrfHeaders() {
  return {
    Origin: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:33002',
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
      headers: csrfHeaders(),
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

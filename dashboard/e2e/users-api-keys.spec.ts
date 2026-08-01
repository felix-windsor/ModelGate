import { expect, test } from '@playwright/test'
import { approvedChangeHeaders, cleanupE2EUsers, csrfHeaders, dateTimeLocal, login, requireE2EEnv, selectApprovedChange } from './helpers'

test.describe('users and API keys', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, requireE2EEnv())
    await cleanupE2EUsers(page)
  })

  test.afterEach(async ({ page }) => {
    await cleanupE2EUsers(page)
  })

  test('admin can see, edit, and clean up a user and API key', async ({ page }) => {
    const suffix = Date.now()
    const username = `e2e_user_${suffix}`
    const email = `${username}@modelgate.local`
    const updatedEmail = `${username}+updated@modelgate.local`
    const password = 'e2e-password-12345'

    const createUserResponse = await page.request.post('/admin/users', {
      headers: await approvedChangeHeaders(page, {
        action: 'identity.permission',
        target: `user:new:${username}`,
        payload: { username, email, role: 'user', status: 'active' },
      }),
      data: {
        username,
        email,
        password,
        role: 'user',
        status: 'active',
      },
    })
    expect(createUserResponse.ok()).toBeTruthy()
    const user = await createUserResponse.json() as { id: string }

    const keyName = `e2e-key-${suffix}`
    const createKeyResponse = await page.request.post('/admin/api-keys', {
      headers: csrfHeaders(),
      data: {
        userId: user.id,
        username,
        name: keyName,
        group: 'e2e',
        allowedModels: ['deepseek-v4-flash'],
        allowedProviders: ['deepseek'],
      },
    })
    expect(createKeyResponse.ok()).toBeTruthy()

    await page.goto('/users')
    const userRow = page.getByRole('row').filter({ hasText: username })
    await expect(userRow).toBeVisible()
    await userRow.getByRole('button').click()
    await page.getByRole('menuitem', { name: /编辑用户/ }).click()

    const dialog = page.getByRole('dialog', { name: '编辑用户' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('邮箱').fill(updatedEmail)
    await dialog.getByLabel('新密码').fill('e2e-password-updated-12345')
    await selectApprovedChange(page, {
      action: 'identity.permission',
      target: `user:${user.id}`,
      payload: { role: 'user', status: 'active' },
    })
    await dialog.getByRole('button', { name: '保存更改' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('row').filter({ hasText: updatedEmail })).toBeVisible()

    await page.goto('/api-keys')
    await page.getByPlaceholder('搜索名称、用户、密钥标识或项目').fill(keyName)
    const keyRow = page.getByRole('row').filter({ hasText: keyName })
    await expect(keyRow).toBeVisible()
    await expect(keyRow).toContainText(username)

    const apiKeysResponse = await page.request.get('/admin/api-keys')
    expect(apiKeysResponse.ok()).toBeTruthy()
    const apiKeys = await apiKeysResponse.json() as Array<{
      name: string
      allowedModels?: string[]
      allowedProviders?: string[]
    }>
    const savedKey = apiKeys.find((apiKey) => apiKey.name === keyName)
    expect(savedKey?.allowedModels).toContain('deepseek-v4-flash')
    expect(savedKey?.allowedProviders).toContain('deepseek')
  })

  test('new client key reveal provides one-time dual-protocol settings', async ({ page }) => {
    const suffix = Date.now()
    const username = `e2e_reveal_${suffix}`
    const email = `${username}@modelgate.local`
    const createUserResponse = await page.request.post('/admin/users', {
      headers: await approvedChangeHeaders(page, {
        action: 'identity.permission',
        target: `user:new:${username}`,
        payload: { username, email, role: 'user', status: 'active' },
      }),
      data: {
        username,
        email,
        password: 'e2e-password-12345',
        role: 'user',
        status: 'active',
      },
    })
    expect(createUserResponse.ok()).toBeTruthy()

    await page.goto('/api-keys')
    await page.getByRole('button', { name: '创建密钥' }).click()
    const dialog = page.getByRole('dialog', { name: '创建客户端密钥' })
    await dialog.getByRole('combobox', { name: '用户' }).click()
    await page.getByRole('option', { name: new RegExp(username) }).click()
    await dialog.getByLabel('名称').fill(`e2e_reveal_key_${suffix}`)
    await dialog.getByRole('button', { name: '创建密钥' }).click()

    const revealedKey = dialog.locator('#new-api-key')
    await expect(revealedKey).toHaveValue(/^sk-mp-/)
    await expect(dialog.getByText('完整密钥只显示这一次。', { exact: false })).toBeVisible()
    await expect(dialog.getByText('Claude Code / Anthropic SDK')).toBeVisible()
    await expect(dialog.getByText('OpenAI SDK')).toBeVisible()
    await expect(dialog.getByText(/同一把密钥可访问 Anthropic Messages 与 OpenAI Chat Completions/)).toBeVisible()
    await dialog.getByRole('button', { name: '已保存，关闭' }).click()
    await expect(dialog).toBeHidden()
  })

  test('issues a bounded service-account key for automation', async ({ page }) => {
    const suffix = Date.now()
    const username = `e2e_service_${suffix}`
    const email = `${username}@modelgate.local`
    const createUserResponse = await page.request.post('/admin/users', {
      headers: await approvedChangeHeaders(page, {
        action: 'identity.permission',
        target: `user:new:${username}`,
        payload: { username, email, role: 'user', status: 'active' },
      }),
      data: { username, email, password: 'e2e-password-12345', role: 'user', status: 'active' },
    })
    expect(createUserResponse.ok()).toBeTruthy()

    const keyName = `e2e_service_key_${suffix}`
    await page.goto('/api-keys')
    await page.getByRole('button', { name: '创建密钥' }).click()
    const dialog = page.getByRole('dialog', { name: '创建客户端密钥' })
    await dialog.getByRole('combobox', { name: '用户' }).click()
    await page.getByRole('option', { name: new RegExp(username) }).click()
    await dialog.getByLabel('名称').fill(keyName)
    await dialog.getByRole('combobox', { name: '主体类型' }).click()
    await page.getByRole('option', { name: '服务账号（自动化）' }).click()
    await dialog.getByLabel(/过期时间/).fill(dateTimeLocal(Date.now() + 30 * 24 * 60 * 60 * 1_000))
    await dialog.getByLabel(/自动化用途/).fill('Playwright nightly regression automation')
    await dialog.getByLabel('允许模型（可选）').fill('deepseek-v4-flash')
    await dialog.getByLabel('允许上游 Provider（可选）').fill('deepseek')
    await dialog.getByRole('button', { name: '创建密钥' }).click()
    await expect(dialog.locator('#new-api-key')).toHaveValue(/^sk-mp-/)
    await dialog.getByRole('button', { name: '已保存，关闭' }).click()

    const response = await page.request.get('/admin/api-keys')
    expect(response.ok()).toBeTruthy()
    const keys = await response.json() as Array<{
      name: string
      principalType?: string
      purpose?: string
      expiresAt?: string
      allowedModels?: string[]
      allowedProviders?: string[]
    }>
    expect(keys.find((key) => key.name === keyName)).toMatchObject({
      principalType: 'service_account',
      purpose: 'Playwright nightly regression automation',
      allowedModels: ['deepseek-v4-flash'],
      allowedProviders: ['deepseek'],
    })
  })
})

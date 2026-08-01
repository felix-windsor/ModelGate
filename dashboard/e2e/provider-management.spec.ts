import { expect, test } from '@playwright/test'
import { cleanupE2EProviders, login, requireE2EEnv, selectApprovedChange } from './helpers'

test.describe('provider management', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, requireE2EEnv())
    await cleanupE2EProviders(page)
  })

  test.afterEach(async ({ page }) => {
    await cleanupE2EProviders(page)
  })

  test('rejects an unreviewed endpoint and manages an approved provider', async ({ page }) => {
    const suffix = Date.now().toString(36)
    const providerId = `e2e_provider_${suffix}`
    const displayName = `E2E Provider ${suffix}`
    const firstModel = `e2e-model-a-${suffix}`
    const secondModel = `e2e-model-b-${suffix}`

    await page.goto('/models')
    await page.getByRole('tab', { name: 'Provider 与凭证' }).click()
    await page.getByRole('button', { name: '新增 Provider' }).click()

    await page.getByPlaceholder('例如: siliconflow', { exact: true }).fill(providerId)
    await page.getByPlaceholder('例如: 第三方 · OpenAI').fill(displayName)
    await page.getByPlaceholder('https://example.com/v1').fill('https://example.com/v1')
    await page.getByPlaceholder('例如: gpt-4o-mini').fill(firstModel)
    await page.getByPlaceholder(/每行一个模型/).fill(`${firstModel}\n${secondModel}`)
    await page.getByRole('switch', { name: '需要 API Key' }).click()

    const unapprovedCreate = page.waitForResponse((response) => (
      response.url().endsWith('/admin/providers') && response.request().method() === 'POST'
    ))
    await page.getByRole('button', { name: '创建 Provider' }).click()
    const unapprovedResponse = await unapprovedCreate
    expect(unapprovedResponse.status()).toBe(403)
    const submittedPayload = unapprovedResponse.request().postDataJSON()

    await selectApprovedChange(page, {
      action: 'provider.allowlist_change',
      target: `provider:${providerId}`,
      payload: submittedPayload,
    })

    const rejectedCreate = page.waitForResponse((response) => (
      response.url().endsWith('/admin/providers') && response.request().method() === 'POST'
    ))
    await page.getByRole('button', { name: '创建 Provider' }).click()
    const rejectedResponse = await rejectedCreate
    expect(rejectedResponse.status()).toBe(403)
    expect(await rejectedResponse.text()).toContain('organization-reviewed catalog')
    await expect(page.getByTestId(`provider-card-${providerId}`)).toHaveCount(0)
    await page.getByRole('dialog', { name: '新增供应商' }).getByRole('button', { name: '取消' }).click()

    const card = page.getByTestId('provider-card-deepseek')
    await expect(card).toBeVisible()

    await selectApprovedChange(page, {
      action: 'provider.allowlist_change',
      target: 'provider:deepseek',
      payload: { disabled: true },
    })
    await card.getByRole('button', { name: '禁用' }).click()
    await expect(card).toContainText('禁用')
    await selectApprovedChange(page, {
      action: 'provider.allowlist_change',
      target: 'provider:deepseek',
      payload: { disabled: false },
    })
    await card.getByRole('button', { name: '恢复' }).click()
    await expect(card.getByRole('button', { name: '禁用' })).toBeVisible()

    await card.getByRole('button', { name: /查看.*模型列表|查看列表/ }).click()
    await expect(card).toContainText('deepseek-v4-flash')
  })

  test('exposes credential pool controls on provider cards', async ({ page }) => {
    const suffix = Date.now().toString(36)
    await page.goto('/models')
    await page.getByRole('tab', { name: 'Provider 与凭证' }).click()
    const card = page.getByTestId('provider-card-deepseek')
    await expect(card).toBeVisible()
    await expect(card).toContainText('默认凭证')

    await card.getByRole('button', { name: '新增' }).click()
    const credentialDialog = page.getByRole('dialog')
    await credentialDialog.getByPlaceholder('例如: account-a').fill(`pool-${suffix}`)
    await credentialDialog.getByPlaceholder('例如: Mimo 主账号').fill('Pool Account A')
    await credentialDialog.getByPlaceholder('例如: MIMO_OPENAI_API_KEY_ALT').fill(`E2E_POOL_KEY_${suffix.toUpperCase()}`)
    await credentialDialog.getByRole('button', { name: '新增账号' }).click()

    await expect(card).toContainText('Pool Account A')
    await expect(card).toContainText('故障切换')
    await expect(card).toContainText('Key 缺失')
    await expect(card).toContainText('暂无请求')

    await card.getByRole('combobox').first().click()
    await page.getByRole('option', { name: '轮询' }).click()
    await expect(card).toContainText('轮询')
  })
})

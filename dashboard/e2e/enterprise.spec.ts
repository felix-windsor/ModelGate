import { expect, test } from '@playwright/test'
import { login, requireE2EEnv } from './helpers'

test.describe('enterprise operations', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, requireE2EEnv())
  })

  test('loads ledger evidence and opens budget details without writing state', async ({ page }) => {
    const enterpriseWrites: string[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.pathname.startsWith('/admin/enterprise/') && request.method() !== 'GET') {
        enterpriseWrites.push(`${request.method()} ${url.pathname}`)
      }
    })

    await page.goto('/enterprise')

    await expect(page.getByRole('heading', { name: '企业运行' })).toBeVisible()
    await expect(page.getByRole('region', { name: '企业账本概览' })).toBeVisible()
    await expect(page.getByRole('region', { name: '企业预算控制' })).toContainText('事务预算控制')
    await expect(page.getByRole('region', { name: '企业请求记录' })).toContainText('Gateway Requests')
    await expect(page.getByLabel('搜索企业账本')).toBeVisible()

    await page.getByRole('button', { name: '管理' }).click()
    const budgetDialog = page.getByRole('dialog', { name: '事务预算与证据' })
    await expect(budgetDialog).toBeVisible()
    await expect(budgetDialog.getByText('推理硬上限')).toBeVisible()
    await expect(budgetDialog.getByText('人工账务调整')).toBeVisible()
    await expect(budgetDialog.getByText('最近证据事件')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(budgetDialog).toBeHidden()
    expect(enterpriseWrites).toEqual([])
  })

  test('loads governance state without creating a change request', async ({ page }) => {
    const governanceWrites: string[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.pathname.startsWith('/admin/governance/') && request.method() !== 'GET') {
        governanceWrites.push(`${request.method()} ${url.pathname}`)
      }
    })

    await page.goto('/governance')

    await expect(page.getByRole('heading', { name: '治理与双人审批' })).toBeVisible()
    await expect(page.getByText('提交高风险变更')).toBeVisible()
    await expect(page.getByText('审批队列')).toBeVisible()
    expect(governanceWrites).toEqual([])
  })

  test('keeps enterprise and governance pages within a 390px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })

    for (const [path, heading] of [
      ['/enterprise', '企业运行'],
      ['/governance', '治理与双人审批'],
    ] as const) {
      await page.goto(path)
      await expect(page.getByRole('heading', { name: heading })).toBeVisible()
      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
      }))
      expect(dimensions.document, `${path} should not overflow the mobile viewport`).toBeLessThanOrEqual(dimensions.viewport)
    }
  })
})

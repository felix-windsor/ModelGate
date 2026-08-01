import { expect, test } from '@playwright/test'
import { login, requireE2EEnv } from './helpers'

test('opens the dual-protocol user guide from the sidebar', async ({ page }) => {
  await login(page, requireE2EEnv())
  await page.getByRole('link', { name: '使用说明' }).click()
  await expect(page).toHaveURL(/\/guide$/)
  await expect(page.getByRole('heading', { name: '用户使用说明' })).toBeVisible()
  await expect(page.getByText('POST /v1/messages')).toBeVisible()
  await expect(page.getByText('POST /v1/chat/completions')).toBeVisible()
  await expect(page.getByText('管理员：首次接入顺序')).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  const hasPageOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(hasPageOverflow).toBeFalsy()
})

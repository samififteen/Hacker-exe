import { expect, test } from '@playwright/test'

test.describe('Hacker.exe gameplay', () => {
  test('landing page boots and enters the simulation', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Hack the', { exact: false })).toBeVisible()
    await expect(page.getByText('Five protocols. One chain of evidence.')).toBeVisible()
    await page.getByRole('link', { name: /start simulation/i }).click()
    await expect(page).toHaveURL(/#\/dashboard/)
    await expect(page.getByText('operator profile')).toBeVisible()
    await expect(page.getByText('ghost').first()).toBeVisible()
  })

  test('terminal accepts commands and builds history', async ({ page }) => {
    await page.goto('/#/workspace')
    const terminal = page.getByTestId('terminal-pane').first()
    await expect(terminal).toBeVisible()
    await terminal.click()
    await page.keyboard.type('whoami')
    await page.keyboard.press('Enter')
    await expect(page.locator('.xterm-rows')).toContainText('uid=1000(ghost)', { timeout: 15_000 })

    await page.keyboard.type('scan 10.0.4.0/24')
    await page.keyboard.press('Enter')
    await expect(page.locator('.xterm-rows')).toContainText('db-01', { timeout: 15_000 })

    await page.keyboard.type('history')
    await page.keyboard.press('Enter')
    await expect(page.locator('.xterm-rows')).toContainText('scan 10.0.4.0/24', { timeout: 15_000 })
  })

  test('solving the first cipher persists progress and XP', async ({ page }) => {
    await page.goto('/#/crypto')
    await page.getByRole('button', { name: 'missions' }).click()
    const answer = page.getByLabel('Answer for Recovery phrase')
    await answer.fill('NEBULA-7')
    await answer.press('Enter')
    await expect(page.getByText('solved', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('50', { exact: false }).first()).toBeVisible()

    await page.reload()
    await page.getByRole('button', { name: 'missions' }).click()
    await expect(page.getByText('solved', { exact: true }).first()).toBeVisible()
  })

  test('mission report requires evidence before submission', async ({ page }) => {
    await page.goto('/#/missions')
    await expect(page.getByRole('heading', { name: 'The Forgotten Server' })).toBeVisible()
    await expect(page.getByText('locked · finish the previous protocol').first()).toBeVisible()
    const reportInput = page.getByRole('textbox', { name: 'Mission report answer' }).first()
    await expect(reportInput).toBeDisabled()
  })
})

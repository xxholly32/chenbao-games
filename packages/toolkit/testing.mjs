import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
export { startPreview } from './preview.mjs'

export function launchBrowser() {
  const fallback = process.platform === 'win32' ? 'msedge' : 'chrome'
  const channel =
    process.env.GAME_BROWSER || (existsSync(chromium.executablePath()) ? 'chromium' : fallback)
  return chromium.launch({
    channel: channel === 'chromium' ? undefined : channel,
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
}

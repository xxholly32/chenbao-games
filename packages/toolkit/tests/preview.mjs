import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { get } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { lanAdapter, sameLan, startPreview } from '../preview.mjs'

test('preview serves only declared game resources on localhost', async (t) => {
  const temp = resolve(tmpdir())
  const root = mkdtempSync(join(temp, 'chenbao-preview-'))
  assert.equal(dirname(root), temp)
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'assets'))
  for (const file of [
    'index.html',
    'game.js',
    'game.css',
    'sw.js',
    'manifest.webmanifest',
    'assets/icon-192.png',
    'assets/world.webp',
    'assets/private.txt',
    'backup.js',
    '.env',
  ]) {
    writeFileSync(join(root, file), file)
  }
  const { url, close } = await startPreview({ root })
  t.after(close)
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/$/)
  assert.equal(await (await fetch(url + '?app=ipad')).text(), 'index.html')
  for (const file of [
    'game.js',
    'game.css',
    'sw.js',
    'manifest.webmanifest',
    'assets/icon-192.png',
    'assets/world.webp',
  ]) {
    assert.equal(await (await fetch(url + file)).text(), file)
  }
  const head = await fetch(url + 'assets/world.webp', { method: 'HEAD' })
  assert.equal(head.headers.get('content-type'), 'image/webp')
  assert.equal(Number(head.headers.get('content-length')), 'assets/world.webp'.length)
  assert.equal(await head.text(), '')
  for (const path of [
    '.env',
    'backup.js',
    'assets/private.txt',
    'assets/',
    '..%2Findex.html',
    '/index.html',
  ]) {
    assert.equal((await fetch(url + path)).status, 404, path)
  }
  assert.equal((await fetch(url, { method: 'POST' })).status, 404)
  const status = await new Promise((resolve, reject) => {
    get(url, { headers: { Host: 'example.invalid' } }, (res) => {
      res.resume()
      resolve(res.statusCode)
    }).on('error', reject)
  })
  assert.equal(status, 404)
})

test('LAN access requires a private IPv4 address in the same subnet', () => {
  const card = { address: '172.16.4.1', netmask: '255.255.254.0' }
  assert.equal(sameLan(card, '172.16.5.2'), true)
  for (const ip of ['172.16.6.2', '172.32.4.2', '127.0.0.1', '::1', '172.16.4.999']) {
    assert.equal(sameLan(card, ip), false)
  }
})

test('LAN adapter selection skips virtual networks and prefers Wi-Fi', () => {
  const card = { family: 'IPv4', address: '10.0.0.2' }
  const wifi = { family: 'IPv4', address: '192.168.1.2' }
  assert.equal(lanAdapter({ docker0: [card], 'vEthernet (WSL)': [card] }), undefined)
  assert.equal(lanAdapter({ Ethernet: [card], WLAN: [wifi] }), wifi)
  assert.equal(lanAdapter({ en0: [card] }), card)
})

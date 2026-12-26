import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { isIPv4 } from 'node:net'
import { networkInterfaces } from 'node:os'
import { extname, join } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
}

// Keep a single build in memory. A request path is never used to open a file.
function readBundle(root) {
  const files = new Map()
  const entries = new Set([
    'index.html',
    'game.js',
    'game.css',
    'sw.js',
    'manifest.webmanifest',
    'three-license.txt',
  ])
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isFile() && entries.has(entry.name)) {
      files.set(entry.name, readFileSync(join(root, entry.name)))
    } else if (entry.isDirectory() && entry.name === 'assets') {
      for (const asset of readdirSync(join(root, 'assets'), { withFileTypes: true })) {
        if (!asset.isFile() || !/^[a-z0-9_-]+\.(png|webp)$/i.test(asset.name)) continue
        const name = 'assets/' + asset.name
        files.set(name, readFileSync(join(root, name)))
      }
    }
  }
  if (!files.has('index.html')) throw Error('缺少 index.html，请先构建游戏。')
  return files
}

function privateIPv4(ip) {
  return isIPv4(ip) && /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(ip)
}

export function sameLan(card, ip) {
  if (!privateIPv4(card.address) || !privateIPv4(ip)) return false
  const host = card.address.split('.')
  const mask = card.netmask.split('.')
  return ip.split('.').every((octet, i) => (octet & mask[i]) === (host[i] & mask[i]))
}

export function lanAdapter(interfaces = networkInterfaces()) {
  // Prefer Wi-Fi when a computer also has Ethernet or virtual adapters.
  const wireless = /^(wi-?fi|wl|无线)/i
  return Object.entries(interfaces)
    .filter(
      ([name]) =>
        !/^(vethernet|veth|docker|br-|vmnet|virtualbox|tun|utun|tap|tailscale|wg\d)/i.test(name),
    )
    .sort(([a], [b]) => Number(wireless.test(b)) - Number(wireless.test(a)))
    .flatMap(([, cards]) => cards)
    .find((card) => !card.internal && card.family === 'IPv4' && privateIPv4(card.address))
}

export async function startPreview({ root = 'dist/web', port = 0, lan = false } = {}) {
  const files = readBundle(root)
  const card = lan ? lanAdapter() : null
  if (lan && !card) throw Error('未找到局域网 IPv4 地址，请先连接可信的家庭网络。')
  const address = card?.address ?? '127.0.0.1'
  const prefix = lan ? '/' + randomBytes(16).toString('hex') + '/' : '/'
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0]
    const file = path.startsWith(prefix) ? path.slice(prefix.length) || 'index.html' : null
    const client = req.socket.remoteAddress
    if (
      (lan ? !sameLan(card, client) : client !== address) ||
      req.headers.host !== url.host ||
      !['GET', 'HEAD'].includes(req.method) ||
      !files.has(file)
    ) {
      res.writeHead(404).end()
      return
    }
    const data = files.get(file)
    res.writeHead(200, {
      'Content-Type': types[extname(file)],
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    })
    res.end(req.method === 'HEAD' ? undefined : data)
  })
  server.listen(port, address)
  await once(server, 'listening')
  const url = new URL(`http://${address}:${server.address().port}${prefix}`)
  const watch =
    lan &&
    setInterval(() => {
      const next = lanAdapter()
      if (next?.address !== address || next.netmask !== card.netmask) {
        console.log('网络已变化，局域网共享已停止。')
        close()
      }
    }, 2500)
  function close() {
    clearInterval(watch)
    return new Promise((resolve) => {
      server.close(() => resolve())
      server.closeAllConnections()
    })
  }
  return { url: url.href, close }
}

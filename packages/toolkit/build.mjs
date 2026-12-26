import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'

const read = (path) => readFileSync(path, 'utf8')
const license = read(new URL('../../LICENSE', import.meta.url))
const serviceWorker = read(new URL('./sw.js', import.meta.url))

async function bundle(sprites, notice) {
  const result = await build({
    entryPoints: ['src/game.mjs'],
    bundle: true,
    minify: true,
    write: false,
    target: 'safari15.4',
    charset: 'utf8',
    define: { INLINE_SPRITES: JSON.stringify(sprites) },
    banner: { js: '/*\n' + notice + '\n*/' },
  })
  return result.outputFiles[0].text
}

export async function buildGame({
  name,
  description,
  themeColor,
  backgroundColor = themeColor,
  startUrl,
  styles,
  images,
  sprites = [],
  thirdPartyLicense,
}) {
  const icons = [180, 192, 512].map((size) => 'icon-' + size + '.png')
  const files = new Map()
  const dataUrls = new Map()
  for (const file of [...icons, ...images, ...sprites]) {
    const bytes = readFileSync('assets/' + file)
    const format = file.endsWith('.png') ? 'png' : 'webp'
    files.set('assets/' + file, bytes)
    dataUrls.set(file, 'data:image/' + format + ';base64,' + bytes.toString('base64'))
  }
  const html = read('src/index.html')
  const css = styles.map((style) => read('src/' + style + '.css')).join('\n')
  const notice = thirdPartyLicense ? license + '\n' + thirdPartyLicense : license
  const js = await bundle(null, notice)
  files.set('index.html', html)
  files.set('game.css', css)
  files.set('game.js', js)
  if (thirdPartyLicense) files.set('three-license.txt', thirdPartyLicense)
  files.set(
    'manifest.webmanifest',
    JSON.stringify(
      {
        id: './',
        scope: './',
        start_url: startUrl,
        display: 'standalone',
        lang: 'zh-CN',
        name,
        short_name: name,
        description,
        theme_color: themeColor,
        background_color: backgroundColor,
        icons: [192, 512].map((n) => ({
          src: 'assets/icon-' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
        })),
      },
      null,
      2,
    ),
  )

  // Dynamic sprites come from JavaScript. Static image references live in HTML and CSS.
  const inlineJs = sprites.length
    ? await bundle(Object.fromEntries(sprites.map((file) => [file, dataUrls.get(file)])), notice)
    : js
  const standalone = html
    .replace(/<link rel="manifest"[^>]*>/, '')
    .replace(/<link rel="stylesheet" href="game.css"[^>]*>/, () => '<style>' + css + '</style>')
    .replace(/assets\/([\w.-]+\.(?:webp|png))/g, (path, file) => {
      if (!dataUrls.has(file)) throw Error('Undeclared asset: ' + path)
      return dataUrls.get(file)
    })
    .replace(
      '<script src="game.js"></script>',
      () => '<script>' + inlineJs.replace(/<\/script/gi, '<\\/script') + '</script>',
    )
  if (
    !standalone.includes('<style>') ||
    !standalone.includes('<script>') ||
    standalone.includes('manifest.webmanifest')
  ) {
    throw Error('Check the manifest, stylesheet and script tags in src/index.html')
  }

  // A change to any cached file, the launch URL or the worker invalidates this build.
  const hash = createHash('sha256').update(serviceWorker).update(startUrl)
  for (const [path, data] of files) hash.update(path).update(data)
  const version = hash.digest('hex').slice(0, 16)
  const sw = serviceWorker
    .replace('__VERSION__', version)
    .replace('__OFFLINE_FILES__', JSON.stringify([...files.keys()]))
    .replace('__START_URL__', startUrl)
  files.set('sw.js', sw)

  rmSync('dist/web', { recursive: true, force: true })
  mkdirSync('dist/web/assets', { recursive: true })
  for (const [path, data] of files) writeFileSync('dist/web/' + path, data)
  writeFileSync('dist/' + name + '.html', standalone)
  console.log(name, '→ dist/' + name + '.html, dist/web/', version)
}

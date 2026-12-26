import qr from 'qrcode-terminal'
import { startPreview } from './preview.mjs'

const [arg, mode, ...extra] = process.argv.slice(2)
const port = Number(arg)
const lan = mode === '--lan'
if (!Number.isInteger(port) || port < 1 || port > 65535 || (mode && !lan) || extra.length) {
  console.error('用法：node serve.mjs <端口> [--lan]')
  process.exitCode = 1
} else {
  try {
    const { url } = await startPreview({ port, lan })
    console.log(`\n${url}\n`)
    if (lan) {
      console.log('请在同一可信局域网内扫码打开，勿分享地址或二维码。')
      qr.generate(url, { small: true })
    }
    console.log('按 Ctrl+C 停止服务。')
  } catch (error) {
    console.error(error.code === 'EADDRINUSE' ? `端口 ${port} 已被占用。` : error.message)
    process.exitCode = 1
  }
}

import { standaloneFile, watchOffline } from '@chenbao/toolkit/offline'

const splash = document.querySelector('#boot')
const statusBtn = document.querySelector('#install')
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches
let state = '正在准备离线版'
function status(s) {
  state = s
  statusBtn.textContent = s
  const live = document.querySelector('#cache-info')
  if (live) live.textContent = s
}
function hide() {
  splash.hidden = true
}
statusBtn.onclick = () => {
  const panel = document.querySelector('#panel')
  const help = standalone
    ? '已从主屏幕打开。'
    : '用 iPad 的 Safari 打开网址，轻点「共享」，选择「添加到主屏幕」。如有「作为网页 App 打开」，请开启后点「添加」。'
  const tip =
    window.isSecureContext && 'serviceWorker' in navigator
      ? '首次从图标打开时请保持联网，等地图显示「可离线游玩」后再断网。'
      : '此地址需要联网才能重新打开。局域网游玩时，请保持电脑上的服务运行。'
  document.querySelector('#content').innerHTML =
    '<h2>在 iPad 上玩</h2><p id="cache-info">' +
    state +
    '</p><p>' +
    help +
    '</p><p>' +
    tip +
    '</p><p>点昵称或「登录」可以导入、导出进度。更新时，请关闭所有游戏窗口再打开。</p><div class="actions"><button class="action green" id="retry">重新检查</button></div>'
  document.querySelector('#retry').onclick = () => location.reload()
  panel.showModal()
}
if (!standaloneFile) {
  splash.hidden = false
  statusBtn.hidden = false
  window.addEventListener('load', () => setTimeout(hide, 320))
  setTimeout(hide, 6000)
  watchOffline(status)
}

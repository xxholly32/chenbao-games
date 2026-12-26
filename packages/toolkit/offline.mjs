// The standalone HTML omits the manifest, even if someone serves it over HTTP.
export const standaloneFile =
  !document.querySelector('link[rel="manifest"]') || location.protocol === 'file:'

export async function watchOffline(status) {
  if (standaloneFile) return status('本地单文件版')
  if (!window.isSecureContext) return status('仅在线游玩 · 刷新需保持连接')
  if (!('serviceWorker' in navigator)) return status('此浏览器仅支持在线游玩')

  const failed = '离线准备失败，请联网后刷新'
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', {
      scope: './',
      updateViaCache: 'none',
    })
    // serviceWorker.ready can stay pending forever if the first download fails.
    const report = () => {
      if (reg.waiting && reg.active) return status('新版已下载，关闭游戏后重开')
      if (reg.active?.state === 'activated') return status('可离线游玩')
      if (!reg.installing && !reg.waiting && !reg.active) status(failed)
    }
    function watch(worker) {
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !reg.active) status(failed)
        else report()
      })
    }
    reg.addEventListener('updatefound', () => watch(reg.installing))
    for (const worker of [reg.installing, reg.waiting, reg.active]) watch(worker)
    report()
  } catch {
    status(failed)
  }
}

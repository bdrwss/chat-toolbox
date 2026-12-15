import assert from 'node:assert/strict'
import { evaluate, loadBrowserModule, withIsolatedPage } from './lib/cdp.mjs'

await withIsolatedPage(960, 720, async cdp => {
  await loadBrowserModule(cdp, 'src/zh/review.js', 'Review')
  const result = await evaluate(cdp, async () => {
    const tick = () => new Promise(resolve => setTimeout(resolve, 0))
    document.body.innerHTML = `<div role="status" data-forge-review-failure="gitlab.com" style="width:275px">
      <span>读取 gitlab.com 的列表失败：���������ļ���</span><span><button>前往配置</button></span></div>
      <div role="status">其他错误��</div>`
    const card = document.body.firstElementChild
    const text = card.firstElementChild
    const settings = card.querySelector('button')
    let calls = 0
    const dispose = globalThis.Review.mountReviewGuard(async () => {
      calls++
      if (calls === 2) throw new Error('probe unavailable')
      return { glab: calls > 2, gh: true }
    })
    await tick()
    const visible = () => card.innerText
    const initial = !visible().includes('�') && visible().includes('未找到 glab') && visible().includes('安装说明') &&
      settings.isConnected && visible().includes('前往配置') && document.querySelectorAll('.dsh-mr-review').length === 1
    const retry = card.querySelector('.dsh-mr-review button')
    retry.click()
    retry.click()
    await tick()
    const failed = visible().includes('暂时无法检测') && !retry.disabled && calls === 2
    retry.click()
    await tick()
    const found = visible().includes('已找到 glab') && !visible().includes('安装说明')
    text.firstChild.data = '请登录 gitlab.com'
    await tick()
    const restored = visible().includes('请登录') && !retry.isConnected
    card.remove()
    await tick()
    text.textContent = 'operable program or batch file.'
    card.setAttribute('data-forge-review-failure', 'github.com')
    document.body.append(card)
    await tick()
    const github = visible().includes('已找到 gh') && calls === 4
    dispose()
    let pending
    const stop = globalThis.Review.mountReviewGuard(signal => {
      pending = signal
      return new Promise(resolve => signal.addEventListener('abort', () => resolve({ gh: false })))
    })
    card.remove()
    await tick()
    stop()
    document.body.append(card)
    return { initial, failed, found, restored, github, clean: pending.aborted && visible().includes('batch file') && !document.querySelector('.dsh-mr-review') }
  })
  assert.deepEqual(result, { initial: true, failed: true, found: true, restored: true, github: true, clean: true })
})

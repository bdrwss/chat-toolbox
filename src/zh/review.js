const attr = 'data-forge-review-failure'
const selector = `[${attr}][role="status"]`
const providers = new Map([
  ['gitlab.com', ['GitLab', 'glab', 'https://docs.gitlab.com/cli/']],
  ['github.com', ['GitHub', 'gh', 'https://cli.github.com/']],
])

// Keep native sign-in, rate-limit and other readable messages intact.
export function reviewIssue(text) {
  if (/\uFFFD{2,}/u.test(text)) return 'damaged'
  if (/operable program or batch file|或批处理文件|\b(?:glab|gh) (?:was not found|is not recognized)|spawn (?:glab|gh) ENOENT/i.test(text)) return 'missing'
  return null
}

function enhance(card, original, host, issue, probe) {
  const doc = card.ownerDocument
  const box = doc.createElement('span')
  box.className = 'dsh-mr-review'
  const message = doc.createElement('span')
  const provider = providers.get(host)
  const fallback = `无法读取 ${host} 的评审列表。${issue === 'damaged' ? '错误信息存在乱码。' : '请检查命令行工具路径。'}`
  message.textContent = fallback
  box.append(message)
  original.after(box)
  const controller = new AbortController()
  if (provider) {
    const [name, tool, url] = provider
    const retry = doc.createElement('button')
    retry.type = 'button'
    retry.title = `重新检查宿主 PATH 中的 ${tool}`
    const install = doc.createElement('a')
    install.href = url
    install.target = '_blank'
    install.rel = 'noopener noreferrer'
    install.textContent = '安装说明'
    box.append(retry, install)
    async function check() {
      if (controller.signal.aborted || retry.disabled) return
      retry.disabled = true
      retry.textContent = '检测中…'
      install.hidden = true
      let found
      try { found = (await probe(controller.signal))?.[tool] } catch { /* Older Hosts may lack this Remote. */ }
      if (controller.signal.aborted) return
      retry.disabled = false
      retry.textContent = '重新检测'
      install.hidden = found !== false
      if (found === false) {
        message.textContent = `${name} 评审列表读取失败。宿主 PATH 中未找到 ${tool}，请安装或在配置中指定完整路径。若不用 ${name}，可在插件管理中停用对应的评审提供方。`
      } else if (found === true) {
        message.textContent = `${fallback}宿主 PATH 中已找到 ${tool}。请核对配置路径和登录状态，再刷新列表。`
      } else {
        message.textContent = `${fallback}暂时无法检测 ${tool}，请稍后重试。`
      }
    }
    retry.onclick = check
    void check()
  }
  return () => { controller.abort(); box.remove() }
}

// ReviewList exposes a host marker but no notice slot. Keep React's original
// span mounted so a later successful refresh or a new error can replace it.
export function mountReviewGuard(probe, doc = globalThis.document, Observer = globalThis.MutationObserver) {
  if (!doc?.body || !doc.head || !Observer) return () => {}
  const style = doc.createElement('style')
  style.textContent = `
    ${selector} > span:first-child:has(+ .dsh-mr-review) { display:none }
    .dsh-mr-review > span { display:block; margin-bottom:4px; line-height:1.55 }
    .dsh-mr-review > :is(button,a) { font:inherit; color:inherit; background:none; border:0; padding:0; margin-right:12px; cursor:pointer; text-decoration:underline; text-underline-offset:3px }
    .dsh-mr-review > :is(button,a):hover { color:var(--dsw-accent, LinkText) }
    .dsh-mr-review > :is(button,a):active { opacity:.7 }
    .dsh-mr-review > :is(button,a):focus-visible { outline:2px solid currentColor; outline-offset:2px }
    .dsh-mr-review > button:disabled { opacity:.6; cursor:wait }
  `
  doc.head.append(style)
  const active = new Map()
  function update(card) {
    const previous = active.get(card)
    const original = card.firstElementChild
    const host = card.getAttribute(attr)
    const text = original?.textContent
    if (card.isConnected && card.matches(selector) && original?.tagName === 'SPAN' && host && text) {
      if (previous && previous.original === original && previous.text === text && previous.host === host) return
      const issue = reviewIssue(text)
      if (issue) {
        previous?.dispose()
        active.set(card, { original, text, host, dispose: enhance(card, original, host, issue, probe) })
        return
      }
    }
    previous?.dispose()
    active.delete(card)
  }
  function scan(node) {
    if (node.matches?.(selector)) update(node)
    node.querySelectorAll(selector).forEach(update)
  }
  const observer = new Observer(records => {
    for (const record of records) {
      const target = record.target.nodeType === 3 ? record.target.parentElement : record.target
      const card = target?.closest?.(selector)
      if (card) update(card)
      else if (active.has(target)) update(target)
      for (const node of record.addedNodes) if (node.nodeType === 1 && !card) scan(node)
    }
    for (const card of active.keys()) if (!card.isConnected) update(card)
  })
  scan(doc.body)
  observer.observe(doc.body, { subtree: true, childList: true, characterData: true, attributeFilter: [attr] })
  return () => {
    observer.disconnect()
    for (const entry of active.values()) entry.dispose()
    active.clear()
    style.remove()
  }
}

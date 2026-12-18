#!/usr/bin/env node
/** Isolated, loopback-only conversational media acceptance test. */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnOwned, stopOwned } from './lib/process.mjs'
import { launchBrowser, openPage, evaluate, waitFor, typeInto, pressKey } from './lib/cdp.mjs'
import { createMediaProvider } from './lib/media-provider.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const packageRoot = process.env.MEDIA_E2E_PACKAGE_ROOT ? resolve(process.env.MEDIA_E2E_PACKAGE_ROOT) : root
const electron = process.env.DSH_NODE_EXECUTABLE
const install = process.env.DSH_INSTALL_DIR
if (!electron || !install) throw new Error('Run inside a DSH profile with DSH_NODE_EXECUTABLE and DSH_INSTALL_DIR')

// Reuse is only for debugging server startup. Acceptance always uses a fresh
// profile so replayed historical tool calls cannot masquerade as new actions.
const reuseDir = process.env.MEDIA_E2E_REUSE
const dir = !reuseDir || process.env.MEDIA_E2E_FRESH === '1'
  ? await mkdtemp(join(tmpdir(), 'dsh-media-e2e-'))
  : resolve(reuseDir)
const home = join(dir, 'home')
const dshHome = join(dir, 'dsh')
const workspace = join(dir, 'workspace')
await Promise.all([home, dshHome, workspace].map(path => mkdir(path, { recursive: true })))
const profile = join(dshHome, 'profiles', 'web')
const env = {
  ...process.env,
  HOME: home, USERPROFILE: home, DSH_HOME: dshHome,
  APPDATA: join(home, 'AppData', 'Roaming'), LOCALAPPDATA: join(home, 'AppData', 'Local'),
  TEMP: dir, TMP: dir, ELECTRON_RUN_AS_NODE: '1', CI: 'true', NO_COLOR: '1',
  MEDIA_FIXTURE_CREDENTIAL: 'local-fixture-only',
}
for (const key of ['DSH_PROFILE', 'DSH_PROFILE_DIR', 'DSH_NODE_EXECUTABLE']) delete env[key]

function cli(args, options = {}) {
  const profileArgs = args[0] === 'plugin' ? [] : ['--profile', 'web']
  return spawnOwned(electron, [join(install, 'lib', 'bin.js'), ...profileArgs, ...args], {
    stdio: ['ignore', 'pipe', 'pipe'], ...options, env,
  })
}
function execute(args, timeout = 120000) {
  const child = cli(args, { stdio: ['ignore', 'pipe', 'pipe'] })
  return new Promise((resolvePromise, rejectPromise) => {
    let stderr = ''
    child.stderr.setEncoding('utf8')
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-4000) })
    const timer = setTimeout(() => { stopOwned(child); rejectPromise(new Error('CLI timeout')) }, timeout)
    child.once('error', rejectPromise)
    child.once('close', code => {
      clearTimeout(timer)
      if (code === 0) resolvePromise()
      else rejectPromise(new Error(`CLI exited ${code}${process.env.E2E_DEBUG === '1' ? `: ${stderr}` : ''}`))
    })
  })
}
function ready(child) {
  return new Promise((resolvePromise, rejectPromise) => {
    let buffer = ''
    const timer = setTimeout(() => rejectPromise(new Error('DSH startup timeout')), 180000)
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    const capture = chunk => {
      if (process.env.E2E_DEBUG === '1') {
        for (const line of String(chunk).split(/\r?\n/)) {
          if (/chat-toolbox|media (?:tool|generation)|MODULE_NOT_FOUND|TypeError|ReferenceError/i.test(line)) {
            console.error('DSH_MEDIA_LOG', line.slice(0, 500))
          }
        }
      }
    }
    child.stdout.on('data', capture)
    child.stderr.on('data', capture)
    const onData = chunk => {
      buffer = (buffer + chunk).slice(-20000)
      const match = buffer.match(/http:\/\/127\.0\.0\.1:(\d+)\/\?token=[\w.%~+=-]+/)
      if (match) {
        clearTimeout(timer)
        child.stdout.off('data', onData)
        child.stderr.off('data', onData)
        resolvePromise(match[0])
      }
    }
    child.stdout.on('data', onData)
    child.stderr.on('data', onData)
    child.once('exit', code => { clearTimeout(timer); rejectPromise(new Error(`DSH exited ${code}`)) })
  })
}

let server
let browser
let provider
try {
  await mkdir(profile, { recursive: true })
  if (!reuseDir) {
    await execute(['--dump-config'])
    const basePatch = await readFile(new URL('../.validation/pinned-headers/e2e/profile-patch.yml', import.meta.url), 'utf8')
    provider = await createMediaProvider()
    await writeFile(join(profile, 'cordis.patch.yml'), basePatch + '\n' + provider.patch)
    // The isolated test profile may run a newer DSH than the manifest's declared
    // engine; allow that exact pair only here, never in the user's real profile.
    const version = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version
    // install points inside app.asar; only Electron's node can read it.
    const { execFileSync } = await import('node:child_process')
    const dshVersion = execFileSync(electron, ['-e', 'process.stdout.write(require(process.argv[1] + "/package.json").version)', install], {
      encoding: 'utf8', env: { ...env, ELECTRON_RUN_AS_NODE: '1' },
    }).trim()
    await execute(['plugin', '--profile', 'web', 'allow-version', `dsh-chat-toolbox@${version}`, '--dsh-version', dshVersion, '--accept-risk'], 30000)
    await execute(['plugin', '--profile', 'web', 'add', resolve(packageRoot), '--ignore-scripts'], 300000)
  } else {
    provider = await createMediaProvider()
    // The reused profile already links this workspace. Only its loopback model
    // port changes, so replace the fixture provider block deterministically.
    const patchPath = join(profile, 'cordis.patch.yml')
    const previous = await readFile(patchPath, 'utf8')
    const marker = '- id: agent-default-model'
    const base = previous.includes(marker) ? previous.slice(0, previous.indexOf(marker)) : previous
    await writeFile(patchPath, base + provider.patch)
    console.log('Reusing isolated profile', dir)
  }
  server = cli(['--host', '127.0.0.1', '--no-open', '--port', '0'])
  const address = await ready(server)
  browser = await launchBrowser()
  const cdp = await openPage(browser)
  const { navigate } = await import('./lib/cdp.mjs')
  await navigate(cdp, address)
  await waitFor(cdp, sel => {
    const node = document.querySelector(sel)
    return node?.isContentEditable && !node.closest('[inert]')
  }, { args: ['[data-composer-input]'], label: 'composer', timeoutMs: 60000 })
  const send = async text => {
    await typeInto(cdp, '[data-composer-input]', text)
    await pressKey(cdp, 'Enter')
  }
  const videoOnly = process.env.MEDIA_E2E_KIND === 'video'
  await send(videoOnly ? '生成一段视频' : '画一只猫')
  if (videoOnly) {
    await waitFor(cdp, () => document.querySelectorAll('.dsh-media-row[data-media-kind="video"] video').length > 0,
      { label: 'inline video player', timeoutMs: 90000 })
    const video = await evaluate(cdp, () => {
      const node = document.querySelector('.dsh-media-row video')
      return { src: node?.currentSrc || node?.src, controls: node?.controls }
    })
    assert.ok(video.src && /chat-toolbox\/media/.test(video.src))
    assert.equal(video.controls, true)
    console.log('PASS video conversation', JSON.stringify(video))
  } else {
  try {
    await waitFor(cdp, () => document.querySelectorAll('.dsh-media-row[data-media-kind="image"] img').length > 0,
      { label: 'inline generated image', timeoutMs: 90000 })
  } catch (error) {
    if (process.env.E2E_DEBUG === '1') console.error('Media fixture requests', JSON.stringify(provider.stats.requests))
    throw error
  }
  await waitFor(cdp, () => {
    const images = [...document.querySelectorAll('.dsh-media-row img')]
    return images.length > 0 && images.every(img => img.complete && img.naturalWidth > 0)
  }, { label: 'decoded generated image', timeoutMs: 30000 })
  const imageState = await evaluate(cdp, async () => {
    const images = [...document.querySelectorAll('.dsh-media-row img')]
    const states = images.map(img => ({ src: img.src, complete: img.complete, width: img.naturalWidth }))
    const first = images[0]
    let response
    if (first?.src) {
      const result = await fetch(first.src)
      response = { status: result.status, type: result.headers.get('content-type'), bytes: (await result.arrayBuffer()).byteLength }
    }
    return { states, response }
  })
  if (process.env.E2E_DEBUG === '1') console.log('IMAGE_STATE', JSON.stringify(imageState))
  assert.ok(imageState.states.every(image => image.complete && image.width > 0))
  }

  if (!videoOnly && process.env.MEDIA_E2E_FULL === '1') {
    await send('基于上一张继续改成夜景')
    await waitFor(cdp, () => document.body.innerText.includes('Media fixture completed.'), { label: 'follow-up turn', timeoutMs: 90000 })
  }

  if (!videoOnly) await send('生成一段视频')
  await waitFor(cdp, () => document.querySelectorAll('.dsh-media-row[data-media-kind="video"] video').length > 0,
    { label: 'inline video player', timeoutMs: 90000 })
  const video = await evaluate(cdp, () => {
    const node = document.querySelector('.dsh-media-row video')
    return { src: node?.currentSrc || node?.src, controls: node?.controls, readyState: node?.readyState }
  })
  assert.ok(video.src && /chat-toolbox\/media/.test(video.src))
  assert.equal(video.controls, true)
  await waitFor(cdp, () => !!document.querySelector('[data-mo-media-trigger]'), { label: 'multimedia picker' })
  if (reuseDir && process.env.MEDIA_E2E_FRESH !== '1') throw new Error('Model write checks require a fresh isolated profile')
  const persisted = await evaluate(cdp, async () => {
    const url = '/api/mo-anything/config'
    const provider = { id: 'fixture', name: 'Local speech fixture', protocol: 'openai-compatible-speech',
      baseUrl: 'https://example.invalid/v1', apiKey: 'local-fixture-only', models: ['speech-test'] }
    const config = { active: { providerId: provider.id, model: provider.models[0] }, providers: [provider] }
    const saved = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'audio', config }) })
    if (!saved.ok) return saved.status
    const loaded = await (await fetch(url, { cache: 'no-store' })).json()
    return loaded.config.audio.active.model === 'speech-test' && loaded.config.audio.providers[0].keyConfigured
      && !JSON.stringify(loaded).includes(provider.apiKey)
  })
  assert.equal(persisted, true)
  await navigate(cdp, address)
  await waitFor(cdp, () => !!document.querySelector('[data-mo-media-trigger]'), { label: 'picker after reload' })
  const { openContextMenu } = await import('./lib/cdp.mjs')
  const { en, zh } = await import('../src/enhancer/client/locale.js')
  await typeInto(cdp, '[data-composer-input]', 'test')
  await openContextMenu(cdp, 'button.dsh-pe-button:enabled')
  await waitFor(cdp, names => {
    const item = [...document.querySelectorAll('[role=menuitem]')].find(node =>
      node.getClientRects().length && names.some(name => node.textContent.includes(name)))
    item?.click()
    return !!item
  }, { label: 'open settings', args: [[en.configurePrompt, zh.configurePrompt]] })
  await waitFor(cdp, () => {
    const tab = [...document.querySelectorAll('button,[role=tab],[role=menuitem]')]
      .find(node => node.getClientRects().length && /^(Models|模型)$/.test(node.textContent.trim()))
    tab?.click()
    return !!tab
  }, { label: 'open models' })
  await waitFor(cdp, () => ['image', 'audio', 'video'].every(kind => {
    const panel = document.querySelector(`[data-mo-media-settings="${kind}"]`)
    return panel?.getClientRects().length && panel.querySelector('button:not(:disabled)') && !panel.querySelector('[role=alert]')
  }), { label: 'three loaded model settings panels' })
  assert.equal(await evaluate(cdp, () => document.querySelector('[data-mo-media-settings="audio"] [data-mo-image-provider-name]')?.textContent), 'Local speech fixture')
  for (const [kind, model] of Object.entries({ image: 'codex/gpt-image-2', audio: 'voice/tts-1', video: 'mcloud/Seedance-2.0' })) {
    const root = `[data-mo-media-settings="${kind}"]`
    await evaluate(cdp, root => document.querySelector(root + ' [data-mo-dsh-add]').click(), root)
    const source = kind === 'audio' ? 'voice-local' : 'media-local'
    for (const [key, value] of [['provider', source], ['model', model]]) {
      if (key === 'model') await evaluate(cdp, root => document.querySelector(root + ' [data-mo-dsh-discover]').click(), root)
      await waitFor(cdp, (root, key, value) => {
        const field = document.querySelector(`${root} [data-mo-dsh-select="${key}"]`)
        if (!field || ![...field.options].some(option => option.value === value)) return false
        field.value = value
        field.dispatchEvent(new Event('change', { bubbles: true }))
        return true
      }, { args: [root, key, value], label: `${kind} ${key} from DSH` })
    }
    await evaluate(cdp, root => document.querySelector(root + ' [data-mo-image-wrap-row] button:last-child').click(), root)
    await waitFor(cdp, root => !document.querySelector(root + ' [data-mo-dsh-select]') &&
      document.querySelector(root)?.textContent.includes('Media Fixture'), { args: [root], label: `save linked ${kind}` })
    const saved = await evaluate(cdp, async kind => {
      const image = kind === 'image'
      const data = await (await fetch(image ? '/api/mo-image/config' : '/api/mo-anything/config')).json()
      const config = image ? data.config : data.config[kind]
      const active = config.providers.find(p => p.id === config.active.providerId)
      return [active?.dshProvider, config.active.model, config.providers.length, JSON.stringify(data).includes('local-fixture-only')]
    }, kind)
    assert.deepEqual(saved, [source, model, kind === 'audio' ? 2 : 1, false])
  }
  console.log('PASS media conversation and model settings', { imageCalls: provider.stats.imageCalls, videoCalls: provider.stats.videoCalls })
} finally {
  if (browser) await browser.close()
  if (server) stopOwned(server)
  provider?.dispose()
}

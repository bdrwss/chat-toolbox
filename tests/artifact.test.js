import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { UPSTREAM_RULES_BANNER } from '../scripts/build.mjs'

const root = new URL('../', import.meta.url)
const read = rel => readFile(new URL(rel, root), 'utf8')

test('browser artifact is a self-contained loader with only baseline externals', async () => {
  const artifact = await read('client.js')
  assert.match(artifact, /^window\.__ModuleLoader__\.load\(\{id:'dsh-chat-toolbox',factory:require=>\{/)
  for (const name of ['react', 'react-dom', 'zod', '@deepseek-ai/dsh-client-ui-primitives']) {
    assert.ok(artifact.includes(`require("${name}")`), `expected external require("${name}")`)
  }
  for (const forbidden of [
    '/api/mo-image/', '/api/mo-anything/', 'settings.models.footer', 'media_generate_', 'chat-toolbox-multimodal',
    '@deepseek-ai/dsh-client-ui-chat',
    '@deepseek-ai/dsh-client-ui-conversation',
    '@deepseek-ai/dsh-client-ui-workspace',
    'document.querySelector',
    'execCommand',
    // The hub has one entry only: its left-navigation panel. It must not be
    // projected into plugin details or duplicated as a standalone MCP section.
    'plugins.detail.section',
    '"chat-toolbox-mcp"',
    'dsh-mcp-page',
    'hubTabConnectors',
    'mcpOverview',
    'mcpSaveServer',
    'mcpRemoveServer',
    'mcpRestartServer',
    'mcpProbeServer',
    'mcpStatuses',
    'mcpEnabled',
    'chat-toolbox-mcp-health',
  ]) {
    assert.equal(artifact.includes(forbidden), false, `forbidden browser pattern: ${forbidden}`)
  }
  for (const slot of [
    'conversation.chat.node',
    'tool.call.toolview',
    'conversation.chat.user.content',
    'conversation.input.dock',
    'conversation.input.right',
    'conversation.input.left',
    'conversation.session.header.utilities',
    'shell.overlay',
    'settings.general.item',
    'settings.section',
  ]) {
    assert.ok(artifact.includes(slot), `expected slot reference: ${slot}`)
  }
  // Both merged feature halves must survive minification into the one bundle.
  for (const marker of [
    'chat-toolbox-json-import',
    'promptEnhancer',
    'chatToolbox',
    'prompt-enhancer.button',
    'dsh-pe-spinner',
    'dsh-pe-button',
    'chat-toolbox-media-mode',
    'dsh-mr-toast',
    'DSH_REF_',
  ]) {
    assert.ok(artifact.includes(marker), `expected merged bundle marker: ${marker}`)
  }
})

test('browser artifact exactly matches an in-memory build of the current sources', async () => {
  const result = await build({
    entryPoints: [fileURLToPath(new URL('../src/client.js', import.meta.url))],
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    charset: 'utf8',
    target: 'es2022',
    minify: true,
    write: false,
    external: ['react', 'react-dom', 'zod', '@deepseek-ai/dsh-client-ui-primitives'],
    logLevel: 'silent',
  })
  const expected = `window.__ModuleLoader__.load({id:'dsh-chat-toolbox',factory:require=>{var module={exports:{}};var exports=module.exports;${UPSTREAM_RULES_BANNER}\n${result.outputFiles[0].text}\nreturn module.exports;}});\n`
  assert.ok((await read('client.js')) === expected, 'client.js differs from a clean build. Run pnpm build.')
})

test('manifest, icon, locales, and detail docs satisfy DSH bundle constraints', async () => {
  const manifest = JSON.parse(await read('package.json'))
  assert.equal(manifest.name, 'dsh-chat-toolbox')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(manifest.dsh.client.immediately, true)
  for (const dep of [
    '@deepseek-ai/dsh-api-remotes',
    '@deepseek-ai/dsh-client-locale',
    '@deepseek-ai/dsh-client-ui-conversation',
    '@deepseek-ai/dsh-client-ui-chat',
    '@deepseek-ai/dsh-client-ui-context-menu',
    '@deepseek-ai/dsh-client-ui-sidebar',
    '@deepseek-ai/dsh-client-ui-workspace',
    '@deepseek-ai/dsh-client-ui-settings',
    '@deepseek-ai/dsh-client-ui-settings-general',
  ]) {
    assert.ok(manifest.dsh.client.inject.includes(dep), `missing client inject: ${dep}`)
  }

  // Ship the docs this package documents, not the whole directory: an internal
  // planning artifact must not ride along in the published tarball.
  assert.equal(manifest.files.includes('docs'), false, 'list docs entries explicitly, not the directory')
  for (const entry of manifest.files.filter(f => f.startsWith('docs/'))) {
    assert.ok([
      'docs/DETAIL.md',
      'docs/DETAIL.zh.md',
      'docs/DETAIL.ja.md',
      'docs/DETAIL.ko.md',
      'docs/GUIDE.md',
      'docs/GUIDE.en.md',
      'docs/RELEASES.md',
      'docs/preview.svg',
      'docs/usage.png',
      'docs/usage.svg',
    ].includes(entry), `unexpected shipped doc: ${entry}`)
  }

  for (const rel of [
    'index.js',
    'client.js',
    'remote.js',
    'cordis.patch.yml',
    'locale/zh.json',
    'locale/en.json',
    'docs/DETAIL.md',
    'docs/DETAIL.zh.md',
    'docs/preview.svg',
    'icon.svg',
    'README.md',
    'CHANGELOG.md',
    'NOTICE.md',
  ]) {
    assert.ok((await read(rel)).length > 0, `missing or empty resource: ${rel}`)
  }

  const icon = await read('icon.svg')
  assert.match(icon, /<svg[^>]+width="36"[^>]+height="36"/)
  for (const forbidden of ['<script', '<image', '<foreignObject', '<style', '<animate', '<text']) {
    assert.equal(icon.includes(forbidden), false, `forbidden tag in icon.svg: ${forbidden}`)
  }
  assert.ok(Buffer.byteLength(icon, 'utf8') <= 64 * 1024)

  const preview = await read('docs/preview.svg')
  for (const forbidden of ['<script', '<foreignObject', 'http://', 'https://']) {
    if (forbidden === 'http://') {
      // Allow XML namespace URI only in xmlns="..."
      assert.equal(preview.replaceAll('http://www.w3.org/2000/svg', '').includes('http://'), false)
    } else {
      assert.equal(preview.includes(forbidden), false, `forbidden content in preview.svg: ${forbidden}`)
    }
  }

  for (const locale of ['zh.json', 'en.json', 'ja.json', 'ko.json']) {
    const dictionary = JSON.parse(await read(`locale/${locale}`))
    assert.equal(typeof dictionary.meta.title, 'string')
    assert.equal(typeof dictionary.meta.description, 'string')
    assert.equal(typeof dictionary.meta.detail, 'string')
    assert.ok((await read(dictionary.meta.detail)).length > 0)
  }
})

test('patch inserts the toolbox plugin row with the manifest name', async () => {
  const patch = await read('cordis.patch.yml')
  assert.match(patch, /id: chat-toolbox/)
  assert.match(patch, /name: 'dsh-chat-toolbox'/)
})

test('locale titles name the toolbox, not a single feature', async () => {
  const zh = JSON.parse(await read('locale/zh.json'))
  const en = JSON.parse(await read('locale/en.json'))
  const ja = JSON.parse(await read('locale/ja.json'))
  const ko = JSON.parse(await read('locale/ko.json'))
  assert.equal(zh.meta.title, '会话工具箱')
  assert.equal(en.meta.title, 'Chat toolbox')
  assert.equal(ja.meta.title, 'チャットツールボックス')
  assert.equal(ko.meta.title, '채팅 도구 상자')
  // Both merged halves must stay discoverable from the description text.
  for (const [locale, dictionary, words] of [
    ['zh', zh, ['撤回', '活动栏', '提示词增强']],
    ['en', en, ['recall', 'activity bar', 'Prompt enhancement']],
    ['ja', ja, ['撤回', 'プロンプト強化']],
    ['ko', ko, ['되돌리기', '프롬프트 강화']],
  ]) {
    for (const word of words) {
      assert.ok(dictionary.meta.description.includes(word), `${locale} description should mention "${word}"`)
    }
  }
})

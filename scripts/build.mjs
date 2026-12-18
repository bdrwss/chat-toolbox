import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, context } from 'esbuild'

const root = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)))
const watch = process.argv.includes('--watch')

/**
 * The three upstream rule texts are MIT-licensed. Keep the notice in the
 * published browser artifact even though minification strips source comments.
 */
export const UPSTREAM_RULES_BANNER = `/*!
 * Built-in legacy / intent-first / WorkBuddy prompt rules:
 * https://github.com/huaguoxingkong/dsh-prompt-rewriter
 * Copyright (c) 2026 dsh-prompt-rewriter contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */`

const options = {
  entryPoints: [path.join(root, 'src/client.js')],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  // DSH serves client modules as UTF-8. Preserve the multilingual text directly.
  charset: 'utf8',
  external: ['react', 'react-dom', 'zod', '@deepseek-ai/dsh-client-ui-primitives'],
  logLevel: watch ? 'warning' : 'silent',
  // Both watch and one-shot builds must publish the same loader wrapper.
  write: false,
  plugins: [{
    name: 'publish-client',
    setup(builder) {
      // Keep the last good artifact usable while a watch edit has syntax errors.
      builder.onEnd(({ errors, outputFiles }) => {
        if (!errors.length) return writeFile(path.join(root, 'client.js'), outputFiles[0].contents)
      })
    },
  }],
  banner: { js: `window.__ModuleLoader__.load({id:'dsh-chat-toolbox',factory:require=>{var module={exports:{}};var exports=module.exports;${UPSTREAM_RULES_BANNER}` },
  footer: { js: '\nreturn module.exports;}});' },
}

// Keep the banner importable by the artifact test without rebuilding as a side effect.
const isMain = process.argv[1] !== undefined
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  if (watch) {
    const watcher = await context(options)
    await watcher.watch()
    console.log('watching src/client.js')
  } else {
    await build(options)
    console.log('Built client.js')
  }
}

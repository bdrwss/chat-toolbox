import { writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)))

const result = await build({
  entryPoints: [path.join(root, 'src/client.js')],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  write: false,
  external: ['react', 'react-dom', 'zod'],
  logLevel: 'silent',
})

const bundled = result.outputFiles[0].text
const artifact = `window.__ModuleLoader__.load({id:'@local/chat-toolbox',factory:require=>{var module={exports:{}};var exports=module.exports;${bundled}\nreturn module.exports;}});\n`
await writeFile(path.join(root, 'client.js'), artifact, 'utf8')
console.log('✓ Built client.js')

#!/usr/bin/env node
/** Local tarball runner. Only a fresh profile created here can reach the live smoke test. */
import { existsSync } from 'node:fs'
import { lstat, mkdir, mkdtemp, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, isAbsolute, join, parse, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripVTControlCharacters } from 'node:util'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { spawnOwned, stopOwned } from './lib/process.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const suites = new Map([
  ['smoke', './smoke.mjs'], ['advisor-review', './advisor-review-dom.mjs'], ['hub', './hub-dom.mjs'], ['workspace', './workspace-dom.mjs'],
  ['sidebar-icons', './sidebar-icon-stability.mjs'], ['sidebar-footer', './sidebar-footer-spacing.mjs'],
  ['sidebar-notices', './sidebar-notices.mjs'], ['sidebar-performance', './sidebar-performance.mjs'], ['touch-ime-scale', './touch-ime-scale.mjs'],
])
const windows = process.platform === 'win32'
const usage = 'Usage: node e2e/isolated.mjs <absolute-local.tgz> [smoke|advisor-review|hub|workspace|sidebar-icons|sidebar-footer|sidebar-notices|sidebar-performance|touch-ime-scale|all]'

async function isolate() {
  const parent = join(root, '.validation')
  await mkdir(parent, { recursive: true })
  if (!(await lstat(parent)).isDirectory()) throw new Error('Invalid validation directory')
  const dir = await mkdtemp(join(parent, 'e2e-'))
  const home = join(dir, 'user')
  // Deep checkout paths can break Linux browser sockets and Windows downloads.
  const temp = await mkdtemp(join(tmpdir(), 'dsh-e2e-'))
  const workspace = join(dir, 'workspace')
  const env = {
    HOME: home, USERPROFILE: home, DSH_HOME: join(dir, 'dsh'),
    APPDATA: join(home, 'AppData', 'Roaming'), LOCALAPPDATA: join(home, 'AppData', 'Local'),
    XDG_CONFIG_HOME: join(home, '.config'), XDG_DATA_HOME: join(home, '.local', 'share'),
    XDG_STATE_HOME: join(home, '.local', 'state'), XDG_CACHE_HOME: join(home, '.cache'),
    TEMP: temp, TMP: temp, TMPDIR: temp, npm_config_cache: join(dir, 'npm-cache'),
  }
  await Promise.all([...new Set([...Object.values(env), workspace])].map(path => mkdir(path, { recursive: true })))
  if (windows) {
    env.HOMEDRIVE = parse(home).root.slice(0, -1)
    env.HOMEPATH = home.slice(env.HOMEDRIVE.length)
  }
  // Pass only OS/runtime essentials. In particular, never inherit a host profile,
  // account variables, package-manager credentials, proxy settings or NODE_OPTIONS.
  const keep = new Set(['PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'PROCESSOR_ARCHITECTURE',
    'PROGRAMFILES', 'PROGRAMFILES(X86)', 'PROGRAMW6432', 'LANG', 'LC_ALL', 'E2E_BROWSER', 'E2E_TIMINGS', 'E2E_DEBUG'])
  for (const key of Object.keys(process.env)) if (!keep.has(key.toUpperCase())) delete process.env[key]
  Object.assign(process.env, env, {
    CI: 'true', NO_COLOR: '1', E2E_ARTIFACTS: join(dir, 'artifacts'), npm_config_userconfig: join(home, '.npmrc'),
    npm_config_globalconfig: join(home, 'global.npmrc'), npm_config_ignore_scripts: 'true',
  })
  process.chdir(workspace)
  return { workspace, profile: join(env.DSH_HOME, 'profiles', 'web') }
}

function cli(args, capture = false) {
  const options = capture ? { stdio: ['ignore', 'pipe', 'pipe'] } : {}
  if (!windows) return spawnOwned('dsh', args, options)
  // npm's Windows launcher is a PowerShell script. Use an argument array, with
  // no interpolated shell command, so package paths can contain spaces.
  const shim = process.env.PATH.split(delimiter).filter(isAbsolute)
    .map(dir => join(dir, 'dsh.ps1')).find(file => existsSync(file))
  if (!shim) throw new Error('Missing dsh.ps1')
  const shell = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  return spawnOwned(shell, ['-NoProfile', '-NonInteractive', '-File', shim, ...args], options)
}

function execute(args, timeoutMs = 60_000) {
  const checkVersion = args[0] === '--version'
  const child = cli(args, checkVersion)
  let version = ''
  if (checkVersion) {
    for (const pipe of [child.stdout, child.stderr]) {
      pipe.setEncoding('utf8')
      pipe.on('data', chunk => { version = (version + chunk).slice(-4096) })
    }
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { stopOwned(child); reject(new Error('CLI timed out')) }, timeoutMs)
    child.once('error', () => { clearTimeout(timer); reject(new Error('CLI unavailable')) })
    child.once('close', code => {
      clearTimeout(timer)
      if (code === 0 && (!checkVersion || /(?:^|\s)v?0[.]3[.]0-rc[.]2(?:$|\s)/.test(stripVTControlCharacters(version)))) resolve()
      else reject(new Error('CLI exited unsuccessfully'))
    })
  })
}

/** Consume only the launcher's complete loopback address, entirely in memory. */
function webReady(child) {
  return new Promise((resolve, reject) => {
    // Never echo CLI output. Only report fixed diagnostic categories.
    const causes = new Set()
    let settled = false
    const fail = () => {
      if (settled) return
      settled = true
      if (causes.size) console.error('DSH startup checks: ' + [...causes].join(', '))
      reject(new Error('Local DSH web did not start'))
    }
    const timer = setTimeout(fail, 240_000)
    child.once('error', () => { clearTimeout(timer); fail() })
    child.once('exit', () => { clearTimeout(timer); fail() })
    const streams = [child.stdout, child.stderr]
    for (const stream of streams) {
      let buffer = ''
      stream.setEncoding('utf8')
      const read = chunk => {
        buffer = (buffer + chunk).slice(-16_384)
        for (const [kind, pattern] of [
          ['arguments', /unknown (option|argument)|invalid option|usage: dsh|unexpected argument/i],
          ['profile', /profile.*(?:invalid|unknown|missing)|config.*(?:invalid|failed)|yaml/i],
          ['runtime module', /cannot find (?:package|module)|MODULE_NOT_FOUND|ERR_PACKAGE_PATH/i],
          ['dependency', /dependency|unresolved|mismatched|plugin failed|cannot resolve/i],
          ['file access', /ENOENT|EPERM|EACCES/], ['network', /ECONN|ENOTFOUND|ETIMEDOUT|EADDRINUSE/],
          ['schema', /validation error|invalid type|parse error|schema/i],
          ['exception', /(?:Syntax|Type|Range|Reference|Cordis)Error/],
          ['port', /port.*(?:range|invalid|positive)/i], ['local listener', /127[.]0[.]0[.]1|localhost/],
        ]) if (pattern.test(buffer)) causes.add(kind)
        const match = stripVTControlCharacters(buffer).match(/http:\/\/127\.0\.0\.1:(\d{1,5})\/\?token=[\w.%~+=-]+(?=\s)/)
        if (!match || Number(match[1]) < 1 || Number(match[1]) > 65535) return
        clearTimeout(timer)
        for (const pipe of streams) {
          pipe.removeAllListeners('data')
          pipe.resume()
        }
        settled = true
        resolve(match[0])
      }
      stream.on('data', read)
    }
  })
}

export async function runCli(argv, runSmoke) {
  const [input, mode = 'all'] = argv
  if (argv.length > 2 || !input || !isAbsolute(input) || !/\.tgz$/i.test(input)
    || (mode !== 'all' && !suites.has(mode)) || (windows && !/^[a-z]:[\\/]/i.test(input))) {
    console.error(usage)
    process.exitCode = 64
    return
  }
  let stage = 'checking the local package'
  let server
  let watchdog
  try {
    const archive = await realpath(input)
    if (!(await stat(archive)).isFile()) throw new Error('Invalid file')
    stage = 'creating isolated directories'
    const { profile, workspace } = await isolate()
    stage = 'checking dsh 0.3.0-rc.2 on PATH'
    await execute(['--version'])
    stage = 'creating the web profile with dsh 0.3.0-rc.2'
    await execute(['--profile', 'web', '--dump-config'])
    const patch = await readFile(new URL('./profile-patch.yml', import.meta.url), 'utf8')
    await writeFile(join(profile, 'cordis.patch.yml'), patch + '\n\n- id: workspace-controller\n  config:\n    documentsDirectory: ' + JSON.stringify(workspace) + '\n')
    stage = 'installing the local tarball with dsh plugin and pnpm'
    await execute(['plugin', '--profile', 'web', 'add', archive, '--ignore-scripts'], 300_000)
    const installed = join(profile, 'node_modules', 'dsh-chat-toolbox')
    if (!(await stat(join(installed, 'client.js'))).isFile()) throw new Error('Missing plugin')
    console.log('Isolated DSH web profile and local package ready')
    for (const [name, entry] of suites) {
      if (mode !== 'all' && mode !== name) continue
      stage = name + ' browser checks (requires Chromium or E2E_BROWSER)'
      console.log('Running ' + name)
      watchdog = setTimeout(() => { console.error('Timeout during ' + stage); process.exit(1) }, 360_000)
      let fixture
      try {
        if (name === 'smoke' || name === 'advisor-review') {
          if (name === 'advisor-review') {
            stage = 'preparing loopback advisor models'
            const git = args => promisify(execFile)('git', args, { cwd: workspace, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))) })
            await git(['init', '-q'])
            await writeFile(join(workspace, 'example.js'), 'const fixtureDefect = true\n')
            await git(['add', 'example.js'])
            fixture = await (await import('./lib/advisor-provider.mjs')).createAdvisorProvider()
            process.env.TOOLBOX_FIXTURE_CREDENTIAL = 'local-fixture-only'
            const configPath = join(profile, 'cordis.patch.yml')
            await writeFile(configPath, await readFile(configPath, 'utf8') + fixture.patch)
          }
          stage = 'starting local DSH web'
          server = cli(['--profile', 'web', '--host', '127.0.0.1', '--no-open', '--port', '0'], true)
          const address = await webReady(server)
          if (name === 'smoke') {
            stage = 'PromptCraft smoke'
            await runSmoke(address)
          } else {
            stage = 'advisor menu and conversation reviews'
            const prepareReview = async () => {
              const { readdir } = await import('node:fs/promises')
              let folder = workspace
              for (let depth = 0; depth < 6; depth++) {
                const dirs = (await readdir(folder, { withFileTypes: true })).filter(d => d.isDirectory() && d.name !== '.git')
                if (!dirs.length) break
                if (dirs.length !== 1) throw new Error('Ambiguous synthetic workspace')
                folder = join(folder, dirs[0].name)
                await writeFile(join(folder, 'example.js'), 'const fixtureDefect = true\n', { flag: 'wx' })
                await promisify(execFile)('git', ['add', 'example.js'], { cwd: folder, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))) })
              }
            }
            await (await import('./advisor-review-dom.mjs')).run(address, fixture.stats, prepareReview)
          }
        } else {
          // Bundle fixture inputs from the installed tarball, not a stale checkout.
          process.chdir(installed)
          await import(entry)
        }
        console.log('PASS ' + name)
      } catch (error) {
        // Keep independent checks running without exposing arbitrary host data.
        // Set E2E_DEBUG=1 locally to print the underlying error for diagnosis.
        if (process.env.E2E_DEBUG === '1') console.error('debug:', error?.stack ?? String(error))
        console.error('FAIL during ' + stage)
        process.exitCode = 1
      } finally {
        clearTimeout(watchdog)
        stopOwned(server)
        server = undefined
        if (fixture) {
          fixture.dispose()
          delete process.env.TOOLBOX_FIXTURE_CREDENTIAL
          console.log('  Local advisor fixture counts', fixture.stats)
        }
      }
    }
  } catch (error) {
    // Child output, page errors and assertion values may contain launch data.
    if (process.env.E2E_DEBUG === '1') console.error('debug:', error?.stack ?? String(error))
    console.error('FAIL during ' + stage)
    process.exitCode = 1
  } finally {
    clearTimeout(watchdog)
    stopOwned(server)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await runCli(process.argv.slice(2), (await import('./smoke.mjs')).runSmoke)
}

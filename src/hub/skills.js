/**
 * Host side of the 技能 tab.
 *
 * Discovery is delegated to DSH: the Session-addressed catalog when a session
 * is known (it includes preset-owned skills), otherwise the global registry.
 * This module only shapes that answer, reads one instruction file, and writes
 * skills under the user DSH skill root.
 *
 * Deletion is deliberately narrower than discovery: only a skill created by
 * this plugin and recorded in `created-skills.json` can be removed, and its
 * resolved file must be the one this plugin wrote. Project skills, bundled
 * skills, and skills added by hand are never deletable from this page.
 */
import { createHash } from 'node:crypto'
import {
  closeSync, mkdirSync, openSync, readFileSync, readSync, rmdirSync, statSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { writeJson } from '../shared/json-store.js'
import { message, NAME_PATTERN, SKILL_LIMITS, storeError as skillError, text, validateFields } from './fields.js'

const FIELDS = Object.entries(SKILL_LIMITS)
const LIMITS = Object.freeze({ ...SKILL_LIMITS, readBytes: 256 * 1024 })
const MANIFEST_NAME = 'created-skills.json'

/** True when `candidate` is `root` or lies below it (path-segment aware). */
export function isPathInside(root, candidate) {
  const rel = relative(resolve(root), resolve(candidate))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

/**
 * Validate the fields of a new skill.
 * @param {unknown} input Raw request.
 * @returns {{ ok: true, skill: object } | { ok: false, errors: Record<string,string> }}
 */
export function validateSkill(input) {
  const result = validateFields(input, FIELDS, 'name', 'whenToUse')
  if (!result.ok) return result
  const skill = result.values
  skill.userInvocable = input.userInvocable !== false
  skill.modelInvocable = input.modelInvocable !== false
  return { ok: true, skill }
}

/**
 * Render one SKILL.md. JSON string quoting is valid YAML, so descriptions with
 * colons, hashes, quotes, or newlines cannot break out of their scalar.
 * @param {object} skill Validated skill.
 * @returns {string}
 */
export function renderSkillMarkdown(skill) {
  const lines = [
    '---',
    `name: ${skill.name}`,
    `description: ${JSON.stringify(skill.description)}`,
  ]
  if (skill.whenToUse !== undefined) lines.push(`whenToUse: ${JSON.stringify(skill.whenToUse)}`)
  if (!skill.modelInvocable) lines.push('disable-model-invocation: true')
  if (!skill.userInvocable) lines.push('user-invocable: false')
  lines.push('---', '', skill.body, '')
  return lines.join('\n')
}

/** Keep even very large previews bounded. Decode only complete UTF-8 characters. */
function preview(path, limit) {
  const fd = openSync(path, 'r')
  try {
    const bytes = Buffer.alloc(limit + 1)
    let size = 0
    while (size < bytes.length) {
      const count = readSync(fd, bytes, { offset: size, length: bytes.length - size })
      if (!count) break
      size += count
    }
    const truncated = size > limit
    const content = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes.subarray(0, Math.min(size, limit)), { stream: truncated })
    return { content, truncated }
  } finally { closeSync(fd) }
}

function normalizeList(value) {
  if (Array.isArray(value?.skills)) return value.skills
  if (Array.isArray(value)) return value
  throw new Error('Expected a skill list')
}

/**
 * @param {{
 *   root: string | (() => string),
 *   stateFile: string | (() => string),
 *   sessionCatalog: () => unknown,
 *   registry: () => unknown,
 * }} options
 */
export function createSkillStore({ root, stateFile, sessionCatalog, registry, workspaces }) {
  const rootPath = () => resolve(typeof root === 'function' ? root() : root)
  const statePath = () => (typeof stateFile === 'function' ? stateFile() : stateFile)

  /**
   * Ownership manifest. Missing file means no managed skills; a malformed file
   * throws for writes so it can never be overwritten with an empty ownership
   * map by accident.
   */
  function readManifest({ strict = true } = {}) {
    let raw
    try {
      raw = readFileSync(statePath(), 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return { skills: Object.create(null) }
      if (!strict) return { skills: Object.create(null), warning: 'manifest-unreadable' }
      throw skillError('skill-manifest-unreadable', `Cannot read ${MANIFEST_NAME}: ${message(error)}`)
    }
    try {
      const parsed = JSON.parse(raw)
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
      if (!parsed.skills || typeof parsed.skills !== 'object' || Array.isArray(parsed.skills)) throw new Error('missing skills map')
      const skills = Object.create(null)
      let invalid = 0
      for (const [name, record] of Object.entries(parsed.skills)) {
        if (!NAME_PATTERN.test(name) || record === null || typeof record !== 'object'
          || typeof record.path !== 'string' || !isPathInside(rootPath(), record.path)) {
          invalid += 1
          continue
        }
        skills[name] = {
          path: resolve(record.path),
          ...(typeof record.createdAt === 'string' ? { createdAt: record.createdAt } : {}),
          ...(typeof record.sha256 === 'string' ? { sha256: record.sha256 } : {}),
        }
      }
      if (strict && invalid > 0) {
        throw skillError('skill-manifest-invalid', `${MANIFEST_NAME} contains ${invalid} invalid record(s)`)
      }
      return invalid ? { skills, warning: 'manifest-invalid' } : { skills }
    } catch (error) {
      if (!strict) return { skills: Object.create(null), warning: 'manifest-invalid' }
      throw skillError('skill-manifest-invalid', `${MANIFEST_NAME} is malformed: ${message(error)}`)
    }
  }

  /**
   * Create the user skill root before discovery.
   *
   * The filesystem provider watches a missing root's *next path* with
   * `fs.watchFile`; a root created after the first catalog read can stay
   * absent from a preset-scoped cached catalog until restart. Ensuring the
   * directory exists before that read means the watcher attaches to the root
   * itself and every later child add/unlink is observed immediately.
   */
  function ensureRoot() {
    mkdirSync(rootPath(), { recursive: true })
  }

  async function discover({ sessionId, cwd, signal } = {}) {
    const catalog = sessionCatalog?.()
    const reg = registry?.()
    let lastError
    if (typeof sessionId === 'string' && sessionId !== '' && typeof catalog?.list === 'function') {
      try {
        const value = await catalog.list({ sessionId }, signal)
        return { skills: normalizeList(value), source: 'session', sessionScoped: true }
      } catch (error) {
        if (signal?.aborted) throw error
        lastError = error
      }
    }
    if (typeof reg?.list === 'function') {
      try {
        const value = await reg.list({ cwd, signal })
        return {
          skills: normalizeList(value).filter(skill => skill?.invocation?.userInvocable !== false),
          source: 'registry',
          sessionScoped: false,
          ...(lastError === undefined ? {} : { warning: 'session-catalog-failed', detail: message(lastError) }),
        }
      } catch (error) {
        if (signal?.aborted) throw error
        lastError = error
      }
    }
    if (lastError !== undefined) throw skillError('skill-list-failed', `Failed to list skills: ${message(lastError)}`)
    return { skills: [], source: 'none', sessionScoped: false }
  }

  function managedView(skill, manifest) {
    const record = manifest.skills[skill.name]
    if (record === undefined) return false
    return typeof skill.path === 'string' && resolve(skill.path) === record.path
  }

  /** Read the description of a file this plugin wrote (generated JSON scalar). */
  function ownedDescription(path) {
    try {
      const match = preview(path, 8192).content.match(/^description:\s*(.+)$/m)
      if (match === null) return ''
      const raw = match[1].trim()
      if (raw.startsWith('"')) {
        try { return JSON.parse(raw) } catch { /* fall through to the raw line */ }
      }
      return raw
    } catch {
      return ''
    }
  }

  // Only trust workspace paths supplied by the Host. A project may shadow a
  // global skill, so query the registry without a cwd for globals as well.
  async function collectProjects(discovered, signal) {
    const projects = new Map()
    const globals = []
    const reg = registry?.()
    let incomplete = false
    const isProject = skill => skill?.source === 'project-dsh' || skill?.source === 'project-agents'
    if (workspaces) {
      try {
        const roots = new Set(workspaces().map(row => row.path).filter(path => typeof path === 'string' && isAbsolute(path)))
        if (discovered.sessionScoped) roots.add(undefined)
        for (const cwd of roots) {
          signal?.throwIfAborted()
          try {
            const result = await reg.list({ cwd, signal })
            for (const skill of normalizeList(result)) {
              if (!skill?.name || skill.invocation?.userInvocable === false) continue
              if (!cwd && !isProject(skill)) globals.push(skill)
              if (cwd && isProject(skill) && typeof skill.path === 'string' && isPathInside(cwd, skill.path)) {
                projects.set(resolve(skill.path), { ...skill, project: cwd })
              }
            }
          } catch (error) {
            if (signal?.aborted) throw error
            incomplete = true
          }
        }
      } catch (error) {
        if (signal?.aborted) throw error
        incomplete = true
      }
    }
    const base = discovered.skills.filter(skill => !isProject(skill)
      && !(typeof skill?.path === 'string' && projects.has(resolve(skill.path))))
    return { rows: [...base, ...globals, ...projects.values()], incomplete }
  }

  async function overview(request = {}, signal) {
    signal?.throwIfAborted()
    // Best effort: a read-only or uncreatable user root must not hide the
    // project, preset, and bundled skills that discovery can still read.
    try { ensureRoot() } catch { /* the provider reports the root as unreadable */ }
    const manifest = readManifest({ strict: false })
    const discovered = await discover({ ...request, signal })
    const { rows, incomplete } = await collectProjects(discovered, signal)
    signal?.throwIfAborted()
    const byName = new Map()
    for (const skill of rows) {
      if (typeof skill?.name !== 'string' || !skill.name) continue
      const key = skill.project ? JSON.stringify([skill.project, skill.name]) : skill.name
      if (byName.has(key)) continue
      const managed = !skill.project && managedView(skill, manifest)
      byName.set(key, {
        ...(skill.project ? { project: skill.project } : {}),
        name: skill.name,
        description: typeof skill.description === 'string' ? skill.description : '',
        ...(typeof skill.whenToUse === 'string' ? { whenToUse: skill.whenToUse } : {}),
        ...(typeof skill.path === 'string' ? { path: skill.path } : {}),
        ...(typeof skill.modelInvocable === 'boolean'
          ? { modelInvocable: skill.modelInvocable }
          : typeof skill.invocation?.modelInvocable === 'boolean'
            ? { modelInvocable: skill.invocation.modelInvocable }
            : {}),
        managed,
        pendingDiscovery: false,
      })
    }
    // A first-ever root can still be absent from the provider's cached catalog
    // until its missing-root probe fires. Show the owned file immediately from
    // the ownership manifest; a later successful discovery replaces this
    // placeholder with the Host's own metadata (same name, same path).
    for (const [name, record] of Object.entries(manifest.skills)) {
      if (byName.has(name)) continue
      try {
        if (!statSync(record.path).isFile()) continue
      } catch { continue }
      byName.set(name, {
        name,
        description: ownedDescription(record.path),
        path: record.path,
        managed: true,
        pendingDiscovery: true,
      })
    }
    const skills = [...byName.values()].sort((left, right) => left.name.localeCompare(right.name))
    return {
      root: rootPath(),
      ...(incomplete ? { projectsIncomplete: true } : {}),
      source: discovered.source,
      sessionScoped: discovered.sessionScoped,
      ...(discovered.warning === undefined ? {} : { warning: discovered.warning }),
      ...(discovered.detail === undefined ? {} : { detail: discovered.detail }),
      ...(manifest.warning === undefined ? {} : { manifestWarning: manifest.warning }),
      skills,
    }
  }

  async function locate(name, request, signal) {
    const view = await overview(request, signal)
    const skill = view.skills.find(item => item.name === name && item.project === request.project)
    if (skill === undefined) throw skillError('skill-not-found', `Skill not found in this view: ${name}`, { name })
    return { view, skill }
  }

  async function read(request = {}, signal) {
    const name = text(request.name)
    if (!NAME_PATTERN.test(name)) throw skillError('skill-invalid-name', 'Invalid skill name', { field: 'name' })
    let skill
    try {
      ({ skill } = await locate(name, request, signal))
    } catch (error) {
      if (signal?.aborted || request.project !== undefined) throw error
      // A just-created skill may not be in the Host's cached catalog yet; the
      // ownership record still gives us the exact file to preview.
      const record = readManifest({ strict: false }).skills[name]
      if (record === undefined) throw error
      skill = {
        name,
        description: ownedDescription(record.path),
        path: record.path,
        managed: true,
        pendingDiscovery: true,
      }
    }
    if (typeof skill.path !== 'string') return { ...skill, content: undefined, truncated: false }
    const stat = statSync(skill.path)
    if (!stat.isFile()) throw skillError('skill-read-failed', 'The skill path is not a regular file')
    return { ...skill, ...preview(skill.path, Math.min(LIMITS.readBytes, stat.size)) }
  }

  async function save(input) {
    const result = validateSkill(input)
    if (!result.ok) throw skillError('skill-invalid', 'The skill is not valid', { errors: result.errors })
    const skill = result.skill
    const root = rootPath()
    const directory = join(root, skill.name)
    const file = join(directory, 'SKILL.md')
    const manifest = readManifest()
    if (manifest.skills[skill.name] !== undefined) {
      throw skillError('skill-exists', `This skill already exists: ${skill.name}`, { name: skill.name })
    }
    // A directory or file that already exists belongs to the user; never
    // overwrite it just because the ownership manifest has no record.
    try {
      statSync(directory)
      throw skillError('skill-exists', `A skill directory already exists: ${skill.name}`, { name: skill.name })
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        if (error instanceof Error && error.code === 'skill-exists') throw error
        throw skillError('skill-save-failed', `Cannot inspect the target skill directory: ${message(error)}`)
      }
    }
    let createdDirectory = false
    try {
      // Create the root explicitly before the child for the same watcher
      // reason as overview(); recursive mkdir alone would create both at once.
      ensureRoot()
      mkdirSync(directory)
      createdDirectory = true
      const markdown = renderSkillMarkdown(skill)
      writeFileSync(file, markdown, { encoding: 'utf8', flag: 'wx' })
      const sha256 = createHash('sha256').update(markdown, 'utf8').digest('hex')
      const next = {
        ...manifest.skills,
        [skill.name]: { path: file, createdAt: new Date().toISOString(), sha256 },
      }
      try {
        writeJson(statePath(), { skills: next })
      } catch (error) {
        // Roll the new file back when its ownership record cannot be persisted;
        // otherwise the page could never delete what it just created.
        try { unlinkSync(file) } catch { /* best-effort rollback */ }
        throw error
      }
      return { name: skill.name, path: file, managed: true }
    } catch (error) {
      if (createdDirectory) {
        try { rmdirSync(directory) } catch { /* not empty or already gone */ }
      }
      if (error instanceof Error && error.code?.startsWith('skill-')) throw error
      throw skillError('skill-save-failed', `Failed to write ${skill.name}/SKILL.md: ${message(error)}`)
    }
  }

  async function remove(input) {
    const name = text(input?.name)
    if (!NAME_PATTERN.test(name)) throw skillError('skill-invalid-name', 'Invalid skill name', { field: 'name' })
    const manifest = readManifest()
    const record = manifest.skills[name]
    if (record === undefined) {
      throw skillError('skill-not-managed', 'Only a skill created by this plugin can be deleted', { name })
    }
    const expected = resolve(rootPath(), name, 'SKILL.md')
    if (record.path !== expected || !isPathInside(rootPath(), record.path)) {
      throw skillError('skill-path-refused', 'The recorded skill path is outside the user skill root', { name })
    }
    let directoryRemoved = false
    try {
      const stat = statSync(record.path)
      if (!stat.isFile()) throw skillError('skill-path-refused', 'The recorded skill is not a regular file', { name })
      unlinkSync(record.path)
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        if (error instanceof Error && error.code?.startsWith('skill-')) throw error
        throw skillError('skill-remove-failed', `Failed to delete ${name}/SKILL.md: ${message(error)}`)
      }
    }
    try {
      rmdirSync(dirname(record.path))
      directoryRemoved = true
    } catch {
      // References/scripts added beside SKILL.md make rmdir fail with ENOTEMPTY;
      // keep those files and remove only the ownership record.
    }
    const next = { ...manifest.skills }
    delete next[name]
    writeJson(statePath(), { skills: next })
    return { removed: true, directoryRemoved }
  }

  return { rootPath, readManifest, overview, read, save, remove, MANIFEST_NAME }
}

export { MANIFEST_NAME as SKILLS_MANIFEST_NAME, LIMITS as SKILL_LIMITS }

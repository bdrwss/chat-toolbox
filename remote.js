import { z } from 'zod'
import { createTypertRemoteInfo } from './src/vendor/typert-remote-info.js'
import { DOCUMENT_LIMITS } from './src/enhancer/documents.js'

const PACKAGE = 'dsh-chat-toolbox'

// Fields pair a lazy validator with its public wire description. Never read
// validation constraints back from the mutable JSON exposed to callers.
function field(create, jsonSchema) {
  return { create, jsonSchema }
}

const text = () => field(() => z.string(), { type: 'string' })
const nonempty = () => field(() => z.string().min(1), { type: 'string', minLength: 1 })
const boundedText = maxLength => field(() => z.string().max(maxLength), { type: 'string', maxLength })
const bool = () => field(() => z.boolean(), { type: 'boolean' })
const confirmed = () => field(() => z.literal(true), { type: 'boolean' })
const number = () => field(() => z.number(), { type: 'number' })
const integer = (minimum = 0) => field(() => z.number().int().min(minimum), { type: 'integer', minimum })
const choice = (...values) => field(() => z.enum([...values]), { type: 'string', enum: [...values] })

function optional(value) {
  return { create: () => value.create().optional(), jsonSchema: value.jsonSchema, optional: true }
}

function array(item, maxItems) {
  return field(() => {
    const schema = z.array(item.create())
    return maxItems === undefined ? schema : schema.max(maxItems)
  }, {
    type: 'array',
    ...(maxItems === undefined ? {} : { maxItems }),
    items: item.jsonSchema,
  })
}

function dictionary(value = text()) {
  return field(() => z.record(z.string(), value.create()), {
    type: 'object',
    additionalProperties: value.jsonSchema,
  })
}

function object(fields, strict = false) {
  const entries = Object.entries(fields)
  const properties = Object.fromEntries(entries.map(([name, value]) => [name, value.jsonSchema]))
  const required = Object.keys(fields).filter(name => !fields[name].optional)
  return field(() => {
    const shape = Object.fromEntries(entries.map(([name, value]) => [name, value.create()]))
    return strict ? z.strictObject(shape) : z.object(shape)
  }, {
    type: 'object',
    properties,
    ...(required.length ? { required } : {}),
    additionalProperties: !strict,
  })
}

function cached(create) {
  let schema
  return () => (schema ??= create())
}

// Cache validators per request type, but give each endpoint fresh JSON. Only
// enhancement opts into strict nested objects. Toolbox drafts strip extra keys.
function requestType(name, fields, { openJson, sharedProperties, acceptsUndefined } = {}) {
  const typeSymbol = `${PACKAGE}#${name}`
  let create, strictCreate
  return description => {
    const loose = object(fields(false))
    const strict = object(fields(true), true)
    create ??= cached(loose.create)
    strictCreate ??= cached(strict.create)
    if (sharedProperties) strict.jsonSchema.properties = loose.jsonSchema.properties
    return {
      name: 'request',
      wire: 'request',
      description,
      source: 'json',
      ...(acceptsUndefined ? { acceptsUndefined } : {}),
      codec: { mode: 'strict', typeSymbol, create, jsonSchema: loose.jsonSchema },
      strictCodec: {
        mode: 'strict',
        typeSymbol,
        create: strictCreate,
        jsonSchema: openJson ? loose.jsonSchema : strict.jsonSchema,
      },
    }
  }
}

function resultType(name, fields) {
  const value = object(fields)
  const create = cached(value.create)
  return description => ({
    mode: 'strict',
    typeSymbol: `${PACKAGE}#${name}`,
    create,
    description,
    jsonSchema: value.jsonSchema,
  })
}

// Recall, archive and undo.
const recallRequest = requestType('RecallRequest', () => ({
  sessionId: nonempty(),
  targetSeq: optional(integer()),
  itemId: optional(nonempty()),
  latest: optional(bool()),
}))

const recallResult = resultType('RecallResult', {
  mode: choice('pending', 'replaced'),
  originalSessionId: nonempty(),
  newSessionId: optional(nonempty()),
  strategy: choice('pending', 'fresh-blank', 'fork'),
  boundarySeq: optional(field(() => z.number().int().min(0).nullable(), {
    type: ['integer', 'null'], minimum: 0,
  })),
  recalledText: text(),
  attachmentCount: integer(),
  recalledAttachments: optional(array(object({
    type: choice('image', 'file'),
    mediaType: optional(text()),
    data: optional(text()),
    name: optional(text()),
    error: optional(bool()),
  }))),
  hadToolCalls: bool(),
  removedMessageCount: integer(1),
  untracked: optional(object({
    created: array(text()),
    modified: array(text()),
    deleted: array(text()),
  })),
  cleanedCount: optional(integer()),
  requiresFileUndo: optional(bool()),
  wasPinned: optional(bool()),
  workspaceId: optional(nonempty()),
})

const archiveRequest = requestType('ArchiveSessionRequest', () => ({ sessionId: nonempty() }))
const archiveResult = resultType('ArchiveSessionResult', { archived: bool() })

const undoRequest = requestType('UndoRecallRequest', () => ({
  originalSessionId: nonempty(),
  newSessionId: nonempty(),
  restorePinned: optional(bool()),
  requiresFileUndo: optional(bool()),
}))
const undoResult = resultType('UndoRecallResult', { restored: bool() })

const purgeResiduesRequest = requestType('PurgeResiduesRequest', () => ({
  sessionId: nonempty(),
  paths: array(nonempty(), 1000),
}))
const purgeResiduesResult = resultType('PurgeResiduesResult', {
  removed: array(text()),
  failed: array(object({ path: text(), message: text() })),
})

// Older Hosts may omit the conversation-area options.
const uiOptionsResult = resultType('UiOptionsResult', {
  sidebarActivityBar: bool(),
  slashMenuZh: bool(),
  slashZhOverrides: dictionary(),
  chatZh: optional(bool()),
  chatZhMode: optional(choice('bilingual', 'zh')),
  chatZhTarget: optional(text()),
  chatZhTranslator: optional(bool()),
  chatZhDict: optional(dictionary()),
  recallEnabled: optional(bool()),
  zhEnabled: optional(bool()),
  enhancerEnabled: optional(bool()),
  hubEnabled: optional(bool()),
  mcpEnabled: optional(bool()),
})
const versionsRequest = requestType('VersionsRequest', () => ({ sessionId: nonempty() }))
const versionsResult = resultType('VersionsResult', {
  currentId: nonempty(),
  versions: array(object({
    id: nonempty(), parentId: optional(nonempty()), at: integer(), title: text(),
    preview: text(), messageCount: integer(), archived: bool(),
  })),
})
const restoreVersionRequest = requestType('RestoreVersionRequest', () => ({ sessionId: nonempty(), versionId: nonempty() }))
const restoreVersionResult = resultType('RestoreVersionResult', { sessionId: nonempty() })

// These four requests historically advertise the same open JSON Schema for
// both codecs, even though the strict validator rejects extra request keys.
const openJson = { openJson: true }
const slashRow = object({
  source: choice('command', 'skill'),
  name: text(),
  description: text(),
})
const scanSlashRequest = requestType('ScanSlashRequest', () => ({
  sessionId: optional(text()),
}), openJson)
const scanSlashResult = resultType('ScanSlashResult', {
  rows: array(slashRow),
  overrides: dictionary(),
})
const translateSlashRequest = requestType('TranslateSlashRequest', () => ({
  items: array(slashRow),
}), openJson)
const translateSlashResult = resultType('TranslateSlashResult', {
  translations: array(object({
    source: choice('command', 'skill'),
    name: text(),
    zh: text(),
  })),
  skipped: integer(),
})

// The Host translates the first 20 fragments and counts the rest in skipped.
const translateChatRequest = requestType('TranslateChatRequest', () => ({
  texts: array(boundedText(1200), 40),
  target: optional(nonempty()),
}), openJson)
const translateChatResult = resultType('TranslateChatResult', {
  translations: array(object({
    text: text(),
    zh: field(() => z.string().nullable(), { type: ['string', 'null'] }),
    error: optional(choice('timeout', 'unavailable', 'failed')),
  })),
  skipped: integer(),
})
const saveSlashOverridesRequest = requestType('SaveSlashOverridesRequest', () => ({
  entries: dictionary(),
}), openJson)
const saveSlashOverridesResult = resultType('SaveSlashOverridesResult', { overrides: dictionary() })

// MCP server management. A Loader !!js expression stays distinguishable from
// literal text, even though the wire schema only advertises string or object.
const mcpValue = field(() => z.union([z.string(), z.object({ js: z.string() })]), {
  type: ['string', 'object'],
})
const mcpStringMap = dictionary(mcpValue)
const mcpDraft = object({
  transport: choice('stdio', 'streamable-http'),
  command: optional(mcpValue),
  args: optional(array(mcpValue)),
  env: optional(mcpStringMap),
  cwd: optional(mcpValue),
  url: optional(mcpValue),
  headers: optional(mcpStringMap),
  enabled: optional(bool()),
  startupTimeoutMs: optional(number()),
  toolCallTimeoutMs: optional(number()),
  closeTimeoutMs: optional(number()),
  reconnect: optional(object({
    enabled: optional(bool()),
    initialDelayMs: optional(number()),
    maxDelayMs: optional(number()),
    maxAttempts: optional(number()),
  })),
})
const mcpStatus = object({
  state: choice('connected', 'connecting', 'reconnecting', 'waiting-credentials', 'disabled', 'failed', 'closed', 'unknown'),
  toolCount: optional(number()),
  toolCallCount: optional(integer()),
  attempt: optional(number()),
  maxAttempts: optional(number()),
  nextRetryAtMs: optional(number()),
  lastError: optional(text()),
  reason: optional(text()),
  closeConfirmed: optional(bool()),
})
const mcpOverview = resultType('McpOverview', {
  requiresInheritanceConfirmation: optional(bool()),
  available: bool(),
  writable: bool(),
  entryId: optional(text()),
  documentPath: optional(text()),
  unavailableReason: optional(choice('manager-missing', 'editor-missing', 'entry-missing')),
  detail: optional(text()),
  servers: array(object({
    name: text(),
    source: choice('configured', 'registered', 'retained'),
    origin: optional(choice('user', 'inherited')),
    overridden: optional(bool()),
    toolNamespace: text(),
    draft: optional(mcpDraft),
    status: mcpStatus,
  })),
})
const mcpStatusesResult = resultType('McpStatusesResult', {
  servers: array(object({
    name: text(),
    configured: bool(),
    status: mcpStatus,
  })),
})
const mcpSaveRequest = requestType('McpSaveRequest', () => ({
  confirmInheritance: optional(confirmed()),
  name: nonempty(),
  originalName: optional(nonempty()),
  draft: mcpDraft,
}))
const mcpSaveResult = resultType('McpSaveResult', { name: text(), entryId: text() })
const mcpRemoveRequest = requestType('McpRemoveRequest', () => ({
  confirmInheritance: optional(confirmed()),
  name: nonempty(),
  restore: optional(bool()),
}))
const mcpRemoveResult = resultType('McpRemoveResult', { removed: confirmed() })
const namedRequest = () => ({ name: nonempty() })
const mcpProbeRequest = requestType('McpProbeRequest', namedRequest)
const mcpProbeResult = resultType('McpProbeResultView', {
  ok: bool(),
  stage: optional(choice('connect', 'list')),
  message: optional(text()),
  durationMs: number(),
  serverInfo: optional(object({ name: text(), version: text() })),
  toolNames: array(text()),
  truncated: bool(),
  closeConfirmed: bool(),
  cleanupError: optional(text()),
})
const mcpRestartRequest = requestType('McpRestartRequest', namedRequest)
const mcpRestartResult = resultType('McpRestartResult', { restarted: confirmed() })

// Expert, skill and connector availability.
const presetReason = () => optional(choice('presets-missing', 'presets-failed'))
const hubStatus = resultType('HubStatus', {
  experts: object({
    available: bool(),
    count: integer(),
    defaultId: optional(nonempty()),
    reason: presetReason(),
  }),
  skills: object({
    registry: bool(),
    sessionCatalog: bool(),
  }),
  connectors: object({
    available: bool(),
    writable: bool(),
    count: integer(),
    reason: optional(text()),
  }),
})

const expertStatus = choice('registered', 'broken', 'unregistered', 'pending')
const expertView = object({
  id: nonempty(),
  name: nonempty(),
  description: optional(text()),
  base: nonempty(),
  promptLength: integer(),
  presetId: nonempty(),
  status: expertStatus,
  detail: optional(text()),
})
const expertsOverview = resultType('ExpertsOverview', {
  available: bool(),
  presetCount: optional(integer()),
  reason: presetReason(),
  detail: optional(text()),
  defaultId: optional(nonempty()),
  presets: array(object({
    id: nonempty(),
    name: optional(text()),
    description: optional(text()),
    order: optional(number()),
    broken: optional(text()),
    isDefault: bool(),
  })),
  experts: array(expertView),
})
const expertId = () => ({ id: nonempty() })
const expertKind = () => choice('preset', 'expert')
const expertsReadRequest = requestType('ExpertsReadRequest', () => ({ ...expertId(), kind: optional(expertKind()) }))
const expertsReadResult = resultType('ExpertsReadResult', {
  kind: expertKind(),
  id: nonempty(),
  name: optional(text()),
  description: optional(text()),
  content: optional(text()),
  broken: optional(text()),
  base: optional(text()),
  prompt: optional(text()),
  promptLength: optional(integer()),
  presetId: optional(text()),
  status: optional(expertStatus),
  detail: optional(text()),
})
// Permit empty fields so the Host can report per-field validation errors.
const expertInput = object({
  id: text(),
  name: text(),
  description: optional(text()),
  base: text(),
  prompt: text(),
})
const expertsSaveRequest = requestType('ExpertsSaveRequest', () => ({ expert: expertInput }))
const expertsSaveResult = resultType('ExpertsSaveResult', { expert: expertView })
const expertsRemoveRequest = requestType('ExpertsRemoveRequest', expertId)
const expertsRemoveResult = resultType('ExpertsRemoveResult', { removed: confirmed() })

// Discovery stays with DSH. A Session and working directory can scope reads.
const skillScope = {
  sessionId: optional(nonempty()),
  cwd: optional(nonempty()),
}
const skillView = {
  name: nonempty(),
  description: text(),
  whenToUse: optional(text()),
  path: optional(text()),
  modelInvocable: optional(bool()),
  managed: bool(),
  pendingDiscovery: optional(bool()),
}
const skillsOverviewRequest = requestType('SkillsOverviewRequest', () => skillScope, {
  sharedProperties: true,
  acceptsUndefined: true,
})
const skillsOverview = resultType('SkillsOverview', {
  root: nonempty(),
  source: choice('session', 'registry', 'none'),
  sessionScoped: bool(),
  warning: optional(text()),
  detail: optional(text()),
  manifestWarning: optional(text()),
  skills: array(object(skillView)),
})
const skillsReadRequest = requestType('SkillsReadRequest', () => ({
  name: nonempty(),
  ...skillScope,
}))
const skillsReadResult = resultType('SkillsReadResult', {
  ...skillView,
  content: optional(text()),
  truncated: optional(bool()),
})
const skillsSaveRequest = requestType('SkillsSaveRequest', () => ({
  skill: object({
    name: text(),
    description: text(),
    whenToUse: optional(text()),
    body: text(),
    userInvocable: optional(bool()),
    modelInvocable: optional(bool()),
  }),
}))
const skillsSaveResult = resultType('SkillsSaveResult', {
  name: nonempty(),
  path: nonempty(),
  managed: confirmed(),
})
const skillsRemoveRequest = requestType('SkillsRemoveRequest', namedRequest)
const skillsRemoveResult = resultType('SkillsRemoveResult', {
  removed: confirmed(),
  directoryRemoved: bool(),
})

// Prompt enhancement. The wire calls the skip count a number, while the Host
// accepts only integers. All composer metadata follows the request strictness.
const enhanceRequest = requestType('EnhanceRequest', strict => ({
  sessionId: nonempty(),
  prompt: nonempty(),
  command: optional(object(namedRequest(), strict)),
  references: optional(array(object({
    marker: nonempty(),
    label: text(),
    clipboardText: nonempty(),
    appearance: optional(choice('session', 'file', 'folder')),
  }, strict))),
  attachments: optional(array(object({
    type: choice('image'),
    mediaType: nonempty(),
    data: nonempty(),
    name: optional(text()),
  }, strict))),
  documents: optional(array(object({
    name: boundedText(DOCUMENT_LIMITS.maxNameChars * 2),
    text: field(() => z.string().min(1).max(DOCUMENT_LIMITS.wireChars), {
      type: 'string',
      minLength: 1,
      maxLength: DOCUMENT_LIMITS.wireChars,
    }),
    truncated: optional(bool()),
  }, strict), DOCUMENT_LIMITS.maxDocuments)),
  documentSkipped: optional(field(() => z.number().int().min(0).max(DOCUMENT_LIMITS.maxReportedSkips), {
    type: 'number',
    minimum: 0,
    maximum: DOCUMENT_LIMITS.maxReportedSkips,
  })),
}))
const previewRequest = requestType('PreviewRequest', () => ({ prompt: nonempty() }))
const enhanceResult = resultType('EnhanceResult', {
  text: nonempty(),
  notes: optional(object({
    historyMessages: number(),
    failed: optional(bool()),
    files: array(object({
      label: text(),
      chars: number(),
      truncated: bool(),
      reason: optional(text()),
    })),
    images: object({ read: number(), skipped: number() }),
    documents: object({
      read: number(),
      skipped: number(),
      truncated: array(object({ name: text(), chars: number() })),
    }),
    expanded: optional(object({
      retries: number(),
      maxTokens: number(),
    })),
  })),
})
const modelListRequest = requestType('ModelListRequest', () => ({}))
const modelListResult = resultType('ModelListResult', {
  routes: array(object({
    provider: nonempty(),
    providerName: nonempty(),
    model: nonempty(),
    name: nonempty(),
    reasoningEfforts: array(object({ id: nonempty(), name: nonempty() })),
  })),
})

// Typert accepts one contribution per package and face. Preserve declaration
// order and emit a fresh parameter list and location for every direct method.
function methods(service, file, definitions) {
  const entries = {}
  for (const [name, { line, file: sourceFile = file, description, request, result }] of Object.entries(definitions)) {
    entries[`${service}/${name}`] = {
      service,
      description,
      invocation: { kind: 'direct' },
      parameters: request ? [request] : [],
      cancellation: { parameter: 'signal' },
      result,
      sourceLocation: { file: sourceFile, line, column: 3 },
    }
  }
  return entries
}

const chatToolbox = methods('chatToolbox', 'index.js', {
  recall: {
    file: 'src/host/recall.js', line: 275,
    description: 'Recall a pending inbox message in place or replace a session from before a sent user message.',
    request: recallRequest('Target session identity and message selector (targetSeq, itemId, or latest).'),
    result: recallResult('Outcome of recalling the targeted message, including replacement session id and recalled text.'),
  },
  finalizeArchive: {
    file: 'src/host/recall.js', line: 515,
    description: 'Archive the original session after the client has switched to the recalled replacement session.',
    request: archiveRequest('Original session identity to archive.'),
    result: archiveResult('Archive confirmation.'),
  },
  undoRecall: {
    file: 'src/host/recall.js', line: 530,
    description: 'Unarchive the original session and restore its pinned state when undoing a recall.',
    request: undoRequest('Original and replacement session identities plus optional pin restoration.'),
    result: undoResult('Restoration confirmation.'),
  },
  archiveChild: {
    file: 'src/host/recall.js', line: 574,
    description: 'Archive the temporary replacement session after the client has navigated back to the restored original session.',
    request: archiveRequest('Temporary replacement session identity to archive.'),
    result: archiveResult('Archive confirmation.'),
  },
  purgeResidues: {
    file: 'src/host/recall.js', line: 214,
    description: 'Delete untracked file residues listed by a recall toast (created files the automatic rollback could not remove), confined to the session workspace.',
    request: purgeResiduesRequest('Session whose workspace scopes the deletion, and the absolute paths to remove.'),
    result: purgeResiduesResult('Paths removed from disk and per-path failures.'),
  },
  uiOptions: {
    file: 'src/zh/host.js', line: 100,
    description: 'Read the live UI feature toggles derived from the plugin configuration, including the conversation-area Chinese layer (chatZh, chatZhMode, chatZhTarget, chatZhTranslator, chatZhDict).',
    result: uiOptionsResult('Feature toggles controlling optional client UI (sidebar activity bar, slash-menu Chinese descriptions) plus user description overrides, the conversation-area Chinese layer (chatZh, chatZhMode, chatZhTarget, chatZhTranslator) and its user dictionary (chatZhDict).'),
  },
  versions: {
    file: 'src/host/recall.js', line: 134,
    description: 'List accessible branches in the current conversation with recent user-message excerpts.',
    request: versionsRequest('Current session.'),
    result: versionsResult('A connected, authorised conversation history.'),
  },
  restoreVersion: {
    file: 'src/host/recall.js', line: 139,
    description: 'Reopen an accessible version without restoring or changing any files.',
    request: restoreVersionRequest('Current session and a version in its history.'),
    result: restoreVersionResult('Session to navigate to.'),
  },
  scanSlash: {
    file: 'src/zh/host.js', line: 129,
    description: 'List every slash-menu row (commands + skills) for a session with its source description.',
    request: scanSlashRequest('Optional session whose command catalog and skill catalog to scan.'),
    result: scanSlashResult('All slash-menu rows with source group, name, and source description.'),
  },
  translateSlash: {
    file: 'src/zh/host.js', line: 185,
    description: 'Machine-translate untranslated slash descriptions to Simplified Chinese via the translator service.',
    request: translateSlashRequest('The untranslated rows to translate.'),
    result: translateSlashResult('Chinese translations keyed by source group and name.'),
  },
  translateChat: {
    file: 'src/zh/host.js', line: 234,
    description: 'Machine-translate conversation row fragments to Simplified Chinese via the translator service, one result per fragment.',
    request: translateChatRequest('Conversation fragments to translate plus an optional target language tag.'),
    result: translateChatResult('Per-fragment Chinese translations (zh: null with an error code when one fragment failed) plus the skipped count.'),
  },
  saveSlashOverrides: {
    file: 'src/zh/host.js', line: 287,
    description: 'Merge description overrides into the user slash-zh.json dictionary and return the merged map.',
    request: saveSlashOverridesRequest('Dictionary entries (name or source:name to Chinese text) to merge and persist.'),
    result: saveSlashOverridesResult('The merged override dictionary after persisting.'),
  },
  mcpOverview: {
    line: 309,
    description: 'Read the profile MCP manager row: configured servers with editable drafts and origins, plus plugin-registered and retained servers with runtime status.',
    result: mcpOverview('Availability, writability, the owning row id and document path, and every managed, registered, or retained MCP server.'),
  },
  mcpStatuses: {
    line: 313,
    description: 'Read runtime MCP statuses only, so the settings page can poll without re-reading the profile document.',
    result: mcpStatusesResult('One normalized runtime status per server the manager reports.'),
  },
  mcpSaveServer: {
    line: 317,
    description: 'Add, edit, rename, enable, or disable one configured MCP server in the manager row.',
    request: mcpSaveRequest('Server name, the name it replaces when renaming, and the transport-shaped draft.'),
    result: mcpSaveResult('The stored server name and the owning manager row id.'),
  },
  mcpRemoveServer: {
    line: 321,
    description: 'Delete a user-added MCP server, or restore an inherited one to its base entry when restore is true.',
    request: mcpRemoveRequest('Server to remove, and whether to restore the inherited entry instead of deleting it.'),
    result: mcpRemoveResult('Removal confirmation.'),
  },
  mcpProbeServer: {
    line: 325,
    description: 'Probe one saved MCP server without touching its live instance: connect, list tools, close.',
    request: mcpProbeRequest('The saved server to probe.'),
    result: mcpProbeResult('Stage-classified probe outcome with tool names and independent cleanup result.'),
  },
  mcpRestartServer: {
    line: 329,
    description: 'Rebuild one MCP server with a fresh reconnect budget.',
    request: mcpRestartRequest('The server to restart.'),
    result: mcpRestartResult('Restart confirmation.'),
  },
  hubStatus: {
    line: 340,
    description: 'Report which expert, skill, and connector sources the running DSH exposes, with counts where they are cheap to read.',
    result: hubStatus('Availability of the agent-preset registry, of the skill registry and the Session-addressed catalog, and of the MCP manager row.'),
  },
  expertsOverview: {
    line: 352,
    description: 'Read the expert tab: the Host presets and the plugin own experts, each with its registration state.',
    result: expertsOverview('Availability of the preset registry, the Host presets it declares, and the plugin experts with their state.'),
  },
  expertsRead: {
    line: 356,
    description: 'Read one preset YAML composition, or one stored expert with its persona prompt.',
    request: expertsReadRequest('Preset or expert id. Specify kind to disambiguate matching ids. Omission keeps expert priority.'),
    result: expertsReadResult('One preset composition or one stored expert, distinguished by kind.'),
  },
  expertsSave: {
    line: 360,
    description: 'Create or replace one expert, persist it, and register it as a preset.',
    request: expertsSaveRequest('The expert to store; invalid input comes back as per-field errors.'),
    result: expertsSaveResult('The stored expert with its registration state.'),
  },
  expertsRemove: {
    line: 364,
    description: 'Delete one expert and withdraw its preset registration.',
    request: expertsRemoveRequest('Expert id to delete.'),
    result: expertsRemoveResult('Removal confirmation.'),
  },
  skillsOverview: {
    line: 368,
    description: 'List the skills visible to one Session or the Host registry, with plugin ownership flags.',
    request: skillsOverviewRequest('Optional Session id and working directory that select the skill view.'),
    result: skillsOverview('The user skill root, discovery source, and visible skills.'),
  },
  skillsRead: {
    line: 372,
    description: 'Read one visible skill instruction file, capped for preview.',
    request: skillsReadRequest('Skill name plus the optional Session scope used for discovery.'),
    result: skillsReadResult('Skill metadata and, for a local file, its bounded text content.'),
  },
  skillsSave: {
    line: 376,
    description: 'Add a skill under the user DSH skill root and record its ownership.',
    request: skillsSaveRequest('Skill name, description, optional when-to-use and invocation flags, and Markdown body.'),
    result: skillsSaveResult('The written skill name and absolute SKILL.md path.'),
  },
  skillsRemove: {
    line: 380,
    description: 'Delete one skill created by this plugin; unmanaged skills are refused.',
    request: skillsRemoveRequest('Skill name to delete.'),
    result: skillsRemoveResult('Removal confirmation and whether the skill directory itself was removed.'),
  },
})

const promptEnhancer = methods('promptEnhancer', 'src/enhancer/service.js', {
  enhance: {
    line: 62,
    description: 'Rewrite composer arguments while protecting command and reference chips.',
    request: enhanceRequest('Session identity, masked command arguments, readable reference marker metadata, and composer images for context.'),
    result: enhanceResult('A complete, non-empty enhanced prompt with every supplied reference marker preserved, plus what context was read, skipped, or truncated.'),
  },
  preview: {
    line: 66,
    description: 'Preview the saved active profile against a sample prompt without touching any draft.',
    request: previewRequest('A sample prompt to rewrite; no Session identity is involved.'),
    result: enhanceResult('A complete, non-empty rewrite of the sample prompt.'),
  },
  listModels: {
    line: 82,
    description: 'List available enhancement models and exact reasoning effort identifiers.',
    request: modelListRequest('Empty model-catalog request.'),
    result: modelListResult('Available provider/model routes and their model-specific reasoning efforts.'),
  },
})

export const TYPERT_REMOTE = createTypertRemoteInfo({
  package: PACKAGE,
  methods: { ...chatToolbox, ...promptEnhancer },
}, z)

export default TYPERT_REMOTE

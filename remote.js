import { z } from 'zod'
import { createTypertRemoteInfo } from './src/vendor/typert-remote-info.js'
import { DOCUMENT_LIMITS } from './src/enhancer/documents.js'

const PACKAGE = 'dsh-chat-toolbox'

let recallRequestSchemaValue
let strictRecallRequestSchemaValue
let recallResultSchemaValue
let archiveRequestSchemaValue
let strictArchiveRequestSchemaValue
let archiveResultSchemaValue
let undoRequestSchemaValue
let strictUndoRequestSchemaValue
let undoResultSchemaValue
let purgeResiduesRequestSchemaValue
let strictPurgeResiduesRequestSchemaValue
let purgeResiduesResultSchemaValue
let uiOptionsResultSchemaValue
let changelogResultSchemaValue

const recallRequestFields = () => ({
  sessionId: z.string().min(1),
  targetSeq: z.number().int().min(0).optional(),
  itemId: z.string().min(1).optional(),
  latest: z.boolean().optional(),
})

const recallRequestSchema = () => (recallRequestSchemaValue ??= z.object(recallRequestFields()))
const strictRecallRequestSchema = () => (strictRecallRequestSchemaValue ??= z.strictObject(recallRequestFields()))

const recallResultSchema = () => (recallResultSchemaValue ??= z.object({
  mode: z.enum(['pending', 'replaced']),
  originalSessionId: z.string().min(1),
  newSessionId: z.string().min(1).optional(),
  strategy: z.enum(['pending', 'fresh-blank', 'fork']),
  boundarySeq: z.number().int().min(0).nullable().optional(),
  recalledText: z.string(),
  attachmentCount: z.number().int().min(0),
  recalledAttachments: z.array(z.object({
    type: z.enum(['image', 'file']),
    mediaType: z.string().optional(),
    data: z.string().optional(),
    name: z.string().optional(),
    error: z.boolean().optional(),
  })).optional(),
  hadToolCalls: z.boolean(),
  removedMessageCount: z.number().int().min(1),
  untracked: z.object({
    created: z.array(z.string()),
    modified: z.array(z.string()),
    deleted: z.array(z.string()),
  }).optional(),
  cleanedCount: z.number().int().min(0).optional(),
  wasPinned: z.boolean().optional(),
  workspaceId: z.string().min(1).optional(),
}))

const purgeResiduesRequestFields = () => ({
  sessionId: z.string().min(1),
  paths: z.array(z.string().min(1)).max(1000),
})

const purgeResiduesRequestSchema = () => (purgeResiduesRequestSchemaValue ??= z.object(purgeResiduesRequestFields()))
const strictPurgeResiduesRequestSchema = () => (strictPurgeResiduesRequestSchemaValue ??= z.strictObject(purgeResiduesRequestFields()))
const purgeResiduesResultSchema = () => (purgeResiduesResultSchemaValue ??= z.object({
  removed: z.array(z.string()),
  failed: z.array(z.object({ path: z.string(), message: z.string() })),
}))

const archiveRequestFields = () => ({
  sessionId: z.string().min(1),
})

const archiveRequestSchema = () => (archiveRequestSchemaValue ??= z.object(archiveRequestFields()))
const strictArchiveRequestSchema = () => (strictArchiveRequestSchemaValue ??= z.strictObject(archiveRequestFields()))

const archiveResultSchema = () => (archiveResultSchemaValue ??= z.object({
  archived: z.boolean(),
}))

const undoRequestFields = () => ({
  originalSessionId: z.string().min(1),
  newSessionId: z.string().min(1),
  restorePinned: z.boolean().optional(),
})

const undoRequestSchema = () => (undoRequestSchemaValue ??= z.object(undoRequestFields()))
const strictUndoRequestSchema = () => (strictUndoRequestSchemaValue ??= z.strictObject(undoRequestFields()))

const undoResultSchema = () => (undoResultSchemaValue ??= z.object({
  restored: z.boolean(),
}))

/** Client UI options: feature toggles the Host derives from its live config. */
const uiOptionsResultSchema = () => (uiOptionsResultSchemaValue ??= z.object({
  sidebarActivityBar: z.boolean(),
  slashMenuZh: z.boolean(),
  slashZhOverrides: z.record(z.string(), z.string()),
  chatZh: z.boolean().optional(),
  chatZhMode: z.enum(['bilingual', 'zh']).optional(),
  chatZhTarget: z.string().optional(),
  // Optional so an older Host that does not report it still parses.
  chatZhTranslator: z.boolean().optional(),
  chatZhDict: z.record(z.string(), z.string()).optional(),
}))

const changelogResultSchema = () => (changelogResultSchemaValue ??= z.object({
  text: z.string().max(20000),
  truncated: z.boolean(),
}))

const changelogResultJsonSchema = {
  type: 'object',
  properties: {
    text: { type: 'string', maxLength: 20000 },
    truncated: { type: 'boolean' },
  },
  required: ['text', 'truncated'],
  additionalProperties: true,
}

const recallRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    sessionId: { type: 'string', minLength: 1 },
    targetSeq: { type: 'integer', minimum: 0 },
    itemId: { type: 'string', minLength: 1 },
    latest: { type: 'boolean' },
  },
  required: ['sessionId'],
  additionalProperties,
})

const recallResultJsonSchema = {
  type: 'object',
  properties: {
    mode: { type: 'string', enum: ['pending', 'replaced'] },
    originalSessionId: { type: 'string', minLength: 1 },
    newSessionId: { type: 'string', minLength: 1 },
    strategy: { type: 'string', enum: ['pending', 'fresh-blank', 'fork'] },
    boundarySeq: { type: ['integer', 'null'], minimum: 0 },
    recalledText: { type: 'string' },
    attachmentCount: { type: 'integer', minimum: 0 },
    recalledAttachments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['image', 'file'] },
          mediaType: { type: 'string' },
          data: { type: 'string' },
          name: { type: 'string' },
          error: { type: 'boolean' },
        },
        required: ['type'],
        additionalProperties: true,
      },
    },
    hadToolCalls: { type: 'boolean' },
    removedMessageCount: { type: 'integer', minimum: 1 },
    untracked: {
      type: 'object',
      properties: {
        created: { type: 'array', items: { type: 'string' } },
        modified: { type: 'array', items: { type: 'string' } },
        deleted: { type: 'array', items: { type: 'string' } },
      },
      required: ['created', 'modified', 'deleted'],
      additionalProperties: true,
    },
    cleanedCount: { type: 'integer', minimum: 0 },
    wasPinned: { type: 'boolean' },
    workspaceId: { type: 'string', minLength: 1 },
  },
  required: ['mode', 'originalSessionId', 'strategy', 'recalledText', 'attachmentCount', 'hadToolCalls', 'removedMessageCount'],
  additionalProperties: true,
}

const purgeResiduesRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    sessionId: { type: 'string', minLength: 1 },
    paths: { type: 'array', maxItems: 1000, items: { type: 'string', minLength: 1 } },
  },
  required: ['sessionId', 'paths'],
  additionalProperties,
})

const purgeResiduesResultJsonSchema = {
  type: 'object',
  properties: {
    removed: { type: 'array', items: { type: 'string' } },
    failed: {
      type: 'array',
      items: {
        type: 'object',
        properties: { path: { type: 'string' }, message: { type: 'string' } },
        required: ['path', 'message'],
        additionalProperties: true,
      },
    },
  },
  required: ['removed', 'failed'],
  additionalProperties: true,
}

const archiveRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    sessionId: { type: 'string', minLength: 1 },
  },
  required: ['sessionId'],
  additionalProperties,
})

const archiveResultJsonSchema = {
  type: 'object',
  properties: {
    archived: { type: 'boolean' },
  },
  required: ['archived'],
  additionalProperties: true,
}

const undoRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    originalSessionId: { type: 'string', minLength: 1 },
    newSessionId: { type: 'string', minLength: 1 },
    restorePinned: { type: 'boolean' },
  },
  required: ['originalSessionId', 'newSessionId'],
  additionalProperties,
})

const undoResultJsonSchema = {
  type: 'object',
  properties: {
    restored: { type: 'boolean' },
  },
  required: ['restored'],
  additionalProperties: true,
}

const uiOptionsResultJsonSchema = {
  type: 'object',
  properties: {
    sidebarActivityBar: { type: 'boolean' },
    slashMenuZh: { type: 'boolean' },
    slashZhOverrides: { type: 'object', additionalProperties: { type: 'string' } },
    chatZh: { type: 'boolean' },
    chatZhMode: { type: 'string', enum: ['bilingual', 'zh'] },
    chatZhTarget: { type: 'string' },
    chatZhTranslator: { type: 'boolean' },
    chatZhDict: { type: 'object', additionalProperties: { type: 'string' } },
  },
  required: ['sidebarActivityBar', 'slashMenuZh', 'slashZhOverrides'],
  additionalProperties: true,
}

/** One slash-menu row: its source group, name, and source description. */
const slashRowFields = () => ({
  source: z.enum(['command', 'skill']),
  name: z.string(),
  description: z.string(),
})
const slashRowJsonSchema = {
  type: 'object',
  properties: {
    source: { type: 'string', enum: ['command', 'skill'] },
    name: { type: 'string' },
    description: { type: 'string' },
  },
  required: ['source', 'name', 'description'],
  additionalProperties: true,
}

let scanSlashRequestSchemaValue
let strictScanSlashRequestSchemaValue
let scanSlashResultSchemaValue
let translateSlashRequestSchemaValue
let strictTranslateSlashRequestSchemaValue
let translateSlashResultSchemaValue
let translateChatRequestSchemaValue
let strictTranslateChatRequestSchemaValue
let translateChatResultSchemaValue
let saveSlashOverridesRequestSchemaValue
let strictSaveSlashOverridesRequestSchemaValue
let saveSlashOverridesResultSchemaValue

const scanSlashRequestSchema = () => (scanSlashRequestSchemaValue ??= z.object({ sessionId: z.string().optional() }))
const strictScanSlashRequestSchema = () => (strictScanSlashRequestSchemaValue ??= z.strictObject({ sessionId: z.string().optional() }))
const scanSlashResultSchema = () => (scanSlashResultSchemaValue ??= z.object({
  rows: z.array(z.object(slashRowFields())),
  overrides: z.record(z.string(), z.string()),
}))
const translateSlashRequestSchema = () => (translateSlashRequestSchemaValue ??= z.object({ items: z.array(z.object(slashRowFields())) }))
const strictTranslateSlashRequestSchema = () => (strictTranslateSlashRequestSchemaValue ??= z.strictObject({ items: z.array(z.object(slashRowFields())) }))
const translateSlashResultSchema = () => (translateSlashResultSchemaValue ??= z.object({
  translations: z.array(z.object({ source: z.enum(['command', 'skill']), name: z.string(), zh: z.string() })),
  skipped: z.number().int().min(0),
}))
/** One conversation fragment's translation; `zh: null` plus `error` marks a soft failure. */
const chatTranslationFields = () => ({
  text: z.string(),
  zh: z.string().nullable(),
  error: z.enum(['timeout', 'unavailable', 'failed']).optional(),
})
// Wire ceiling for one request: at most 40 fragments of at most 1200 characters each.
// The Host translates the first 20 and counts the rest in `skipped`.
const translateChatRequestSchema = () => (translateChatRequestSchemaValue ??= z.object({
  texts: z.array(z.string().max(1200)).max(40),
  target: z.string().min(1).optional(),
}))
const strictTranslateChatRequestSchema = () => (strictTranslateChatRequestSchemaValue ??= z.strictObject({
  texts: z.array(z.string().max(1200)).max(40),
  target: z.string().min(1).optional(),
}))
const translateChatResultSchema = () => (translateChatResultSchemaValue ??= z.object({
  translations: z.array(z.object(chatTranslationFields())),
  skipped: z.number().int().min(0),
}))
const saveSlashOverridesRequestSchema = () => (saveSlashOverridesRequestSchemaValue ??= z.object({ entries: z.record(z.string(), z.string()) }))
const strictSaveSlashOverridesRequestSchema = () => (strictSaveSlashOverridesRequestSchemaValue ??= z.strictObject({ entries: z.record(z.string(), z.string()) }))
const saveSlashOverridesResultSchema = () => (saveSlashOverridesResultSchemaValue ??= z.object({ overrides: z.record(z.string(), z.string()) }))

const scanSlashRequestJsonSchema = {
  type: 'object',
  properties: { sessionId: { type: 'string' } },
  additionalProperties: true,
}
const scanSlashResultJsonSchema = {
  type: 'object',
  properties: {
    rows: { type: 'array', items: slashRowJsonSchema },
    overrides: { type: 'object', additionalProperties: { type: 'string' } },
  },
  required: ['rows', 'overrides'],
  additionalProperties: true,
}
const translateSlashRequestJsonSchema = {
  type: 'object',
  properties: { items: { type: 'array', items: slashRowJsonSchema } },
  required: ['items'],
  additionalProperties: true,
}
const translateSlashResultJsonSchema = {
  type: 'object',
  properties: {
    translations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          source: { type: 'string', enum: ['command', 'skill'] },
          name: { type: 'string' },
          zh: { type: 'string' },
        },
        required: ['source', 'name', 'zh'],
        additionalProperties: true,
      },
    },
    skipped: { type: 'integer', minimum: 0 },
  },
  required: ['translations', 'skipped'],
  additionalProperties: true,
}
const translateChatRequestJsonSchema = {
  type: 'object',
  properties: {
    texts: { type: 'array', maxItems: 40, items: { type: 'string', maxLength: 1200 } },
    target: { type: 'string', minLength: 1 },
  },
  required: ['texts'],
  additionalProperties: true,
}
const translateChatResultJsonSchema = {
  type: 'object',
  properties: {
    translations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          zh: { type: ['string', 'null'] },
          error: { type: 'string', enum: ['timeout', 'unavailable', 'failed'] },
        },
        required: ['text', 'zh'],
        additionalProperties: true,
      },
    },
    skipped: { type: 'integer', minimum: 0 },
  },
  required: ['translations', 'skipped'],
  additionalProperties: true,
}
const saveSlashOverridesRequestJsonSchema = {
  type: 'object',
  properties: { entries: { type: 'object', additionalProperties: { type: 'string' } } },
  required: ['entries'],
  additionalProperties: true,
}
const saveSlashOverridesResultJsonSchema = {
  type: 'object',
  properties: { overrides: { type: 'object', additionalProperties: { type: 'string' } } },
  required: ['overrides'],
  additionalProperties: true,
}

// ---------------------------------------------------------------------------
// MCP server management (`chatToolbox/mcp*`). The page edits the `servers` map
// of the profile's `@deepseek-ai/dsh-mcp-manager` row; `{ js }` marks a value
// the profile stores as a Loader `!!js` expression, so a literal string and an
// expression never collide on the wire.
// ---------------------------------------------------------------------------

let mcpOverviewSchemaValue
let mcpStatusesResultSchemaValue
let mcpSaveRequestSchemaValue
let strictMcpSaveRequestSchemaValue
let mcpSaveResultSchemaValue
let mcpRemoveRequestSchemaValue
let strictMcpRemoveRequestSchemaValue
let mcpRemoveResultSchemaValue
let mcpProbeRequestSchemaValue
let strictMcpProbeRequestSchemaValue
let mcpProbeResultSchemaValue
let mcpRestartRequestSchemaValue
let strictMcpRestartRequestSchemaValue
let mcpRestartResultSchemaValue

/** A transport string: literal text or a Loader `!!js` expression marker. */
const mcpValueFields = () => z.union([z.string(), z.object({ js: z.string() })])

const mcpDraftFields = () => ({
  transport: z.enum(['stdio', 'streamable-http']),
  command: mcpValueFields().optional(),
  args: z.array(mcpValueFields()).optional(),
  env: z.record(z.string(), mcpValueFields()).optional(),
  cwd: mcpValueFields().optional(),
  url: mcpValueFields().optional(),
  headers: z.record(z.string(), mcpValueFields()).optional(),
  enabled: z.boolean().optional(),
  startupTimeoutMs: z.number().optional(),
  toolCallTimeoutMs: z.number().optional(),
  closeTimeoutMs: z.number().optional(),
  reconnect: z.object({
    enabled: z.boolean().optional(),
    initialDelayMs: z.number().optional(),
    maxDelayMs: z.number().optional(),
    maxAttempts: z.number().optional(),
  }).optional(),
})

const mcpStatusFields = () => ({
  state: z.enum(['connected', 'connecting', 'reconnecting', 'waiting-credentials', 'disabled', 'failed', 'closed', 'unknown']),
  toolCount: z.number().optional(),
  attempt: z.number().optional(),
  maxAttempts: z.number().optional(),
  nextRetryAtMs: z.number().optional(),
  lastError: z.string().optional(),
  reason: z.string().optional(),
  closeConfirmed: z.boolean().optional(),
})

const mcpServerViewFields = () => ({
  name: z.string(),
  source: z.enum(['configured', 'registered', 'retained']),
  origin: z.enum(['user', 'inherited']).optional(),
  overridden: z.boolean().optional(),
  toolNamespace: z.string(),
  draft: z.object(mcpDraftFields()).optional(),
  status: z.object(mcpStatusFields()),
})

const mcpOverviewFields = () => ({
  available: z.boolean(),
  writable: z.boolean(),
  entryId: z.string().optional(),
  documentPath: z.string().optional(),
  unavailableReason: z.enum(['manager-missing', 'editor-missing', 'entry-missing']).optional(),
  detail: z.string().optional(),
  servers: z.array(z.object(mcpServerViewFields())),
})

const mcpStatusesResultFields = () => ({
  servers: z.array(z.object({
    name: z.string(),
    configured: z.boolean(),
    status: z.object(mcpStatusFields()),
  })),
})

const mcpSaveRequestFields = () => ({
  name: z.string().min(1),
  originalName: z.string().min(1).optional(),
  draft: z.object(mcpDraftFields()),
})

const mcpRemoveRequestFields = () => ({
  name: z.string().min(1),
  restore: z.boolean().optional(),
})

const mcpProbeRequestFields = () => ({ name: z.string().min(1) })

const mcpRestartRequestFields = () => ({ name: z.string().min(1) })

const mcpOverviewSchema = () => (mcpOverviewSchemaValue ??= z.object(mcpOverviewFields()))
const mcpStatusesResultSchema = () => (mcpStatusesResultSchemaValue ??= z.object(mcpStatusesResultFields()))
const mcpSaveRequestSchema = () => (mcpSaveRequestSchemaValue ??= z.object(mcpSaveRequestFields()))
const strictMcpSaveRequestSchema = () => (strictMcpSaveRequestSchemaValue ??= z.strictObject(mcpSaveRequestFields()))
const mcpSaveResultSchema = () => (mcpSaveResultSchemaValue ??= z.object({ name: z.string(), entryId: z.string() }))
const mcpRemoveRequestSchema = () => (mcpRemoveRequestSchemaValue ??= z.object(mcpRemoveRequestFields()))
const strictMcpRemoveRequestSchema = () => (strictMcpRemoveRequestSchemaValue ??= z.strictObject(mcpRemoveRequestFields()))
const mcpRemoveResultSchema = () => (mcpRemoveResultSchemaValue ??= z.object({ removed: z.literal(true) }))
const mcpProbeRequestSchema = () => (mcpProbeRequestSchemaValue ??= z.object(mcpProbeRequestFields()))
const strictMcpProbeRequestSchema = () => (strictMcpProbeRequestSchemaValue ??= z.strictObject(mcpProbeRequestFields()))
const mcpProbeResultSchema = () => (mcpProbeResultSchemaValue ??= z.object({
  ok: z.boolean(),
  stage: z.enum(['connect', 'list']).optional(),
  message: z.string().optional(),
  durationMs: z.number(),
  serverInfo: z.object({ name: z.string(), version: z.string() }).optional(),
  toolNames: z.array(z.string()),
  truncated: z.boolean(),
  closeConfirmed: z.boolean(),
  cleanupError: z.string().optional(),
}))
const mcpRestartRequestSchema = () => (mcpRestartRequestSchemaValue ??= z.object(mcpRestartRequestFields()))
const strictMcpRestartRequestSchema = () => (strictMcpRestartRequestSchemaValue ??= z.strictObject(mcpRestartRequestFields()))
const mcpRestartResultSchema = () => (mcpRestartResultSchemaValue ??= z.object({ restarted: z.literal(true) }))

const mcpValueJsonSchema = { type: ['string', 'object'] }
const mcpStringMapJsonSchema = { type: 'object', additionalProperties: mcpValueJsonSchema }
const mcpDraftJsonSchema = {
  type: 'object',
  properties: {
    transport: { type: 'string', enum: ['stdio', 'streamable-http'] },
    command: mcpValueJsonSchema,
    args: { type: 'array', items: mcpValueJsonSchema },
    env: mcpStringMapJsonSchema,
    cwd: mcpValueJsonSchema,
    url: mcpValueJsonSchema,
    headers: mcpStringMapJsonSchema,
    enabled: { type: 'boolean' },
    startupTimeoutMs: { type: 'number' },
    toolCallTimeoutMs: { type: 'number' },
    closeTimeoutMs: { type: 'number' },
    reconnect: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        initialDelayMs: { type: 'number' },
        maxDelayMs: { type: 'number' },
        maxAttempts: { type: 'number' },
      },
      additionalProperties: true,
    },
  },
  required: ['transport'],
  additionalProperties: true,
}
const mcpStatusJsonSchema = {
  type: 'object',
  properties: {
    state: { type: 'string', enum: ['connected', 'connecting', 'reconnecting', 'waiting-credentials', 'disabled', 'failed', 'closed', 'unknown'] },
    toolCount: { type: 'number' },
    attempt: { type: 'number' },
    maxAttempts: { type: 'number' },
    nextRetryAtMs: { type: 'number' },
    lastError: { type: 'string' },
    reason: { type: 'string' },
    closeConfirmed: { type: 'boolean' },
  },
  required: ['state'],
  additionalProperties: true,
}
const mcpServerViewJsonSchema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    source: { type: 'string', enum: ['configured', 'registered', 'retained'] },
    origin: { type: 'string', enum: ['user', 'inherited'] },
    overridden: { type: 'boolean' },
    toolNamespace: { type: 'string' },
    draft: mcpDraftJsonSchema,
    status: mcpStatusJsonSchema,
  },
  required: ['name', 'source', 'toolNamespace', 'status'],
  additionalProperties: true,
}
const mcpOverviewJsonSchema = {
  type: 'object',
  properties: {
    available: { type: 'boolean' },
    writable: { type: 'boolean' },
    entryId: { type: 'string' },
    documentPath: { type: 'string' },
    unavailableReason: { type: 'string', enum: ['manager-missing', 'editor-missing', 'entry-missing'] },
    detail: { type: 'string' },
    servers: { type: 'array', items: mcpServerViewJsonSchema },
  },
  required: ['available', 'writable', 'servers'],
  additionalProperties: true,
}
const mcpStatusesResultJsonSchema = {
  type: 'object',
  properties: {
    servers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          configured: { type: 'boolean' },
          status: mcpStatusJsonSchema,
        },
        required: ['name', 'configured', 'status'],
        additionalProperties: true,
      },
    },
  },
  required: ['servers'],
  additionalProperties: true,
}
const mcpSaveRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1 },
    originalName: { type: 'string', minLength: 1 },
    draft: mcpDraftJsonSchema,
  },
  required: ['name', 'draft'],
  additionalProperties,
})
const mcpSaveResultJsonSchema = {
  type: 'object',
  properties: { name: { type: 'string' }, entryId: { type: 'string' } },
  required: ['name', 'entryId'],
  additionalProperties: true,
}
const mcpRemoveRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { name: { type: 'string', minLength: 1 }, restore: { type: 'boolean' } },
  required: ['name'],
  additionalProperties,
})
const mcpRemoveResultJsonSchema = {
  type: 'object',
  properties: { removed: { type: 'boolean' } },
  required: ['removed'],
  additionalProperties: true,
}
const mcpProbeRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { name: { type: 'string', minLength: 1 } },
  required: ['name'],
  additionalProperties,
})
const mcpProbeResultJsonSchema = {
  type: 'object',
  properties: {
    ok: { type: 'boolean' },
    stage: { type: 'string', enum: ['connect', 'list'] },
    message: { type: 'string' },
    durationMs: { type: 'number' },
    serverInfo: {
      type: 'object',
      properties: { name: { type: 'string' }, version: { type: 'string' } },
      required: ['name', 'version'],
      additionalProperties: true,
    },
    toolNames: { type: 'array', items: { type: 'string' } },
    truncated: { type: 'boolean' },
    closeConfirmed: { type: 'boolean' },
    cleanupError: { type: 'string' },
  },
  required: ['ok', 'durationMs', 'toolNames', 'truncated', 'closeConfirmed'],
  additionalProperties: true,
}
const mcpRestartRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { name: { type: 'string', minLength: 1 } },
  required: ['name'],
  additionalProperties,
})
const mcpRestartResultJsonSchema = {
  type: 'object',
  properties: { restarted: { type: 'boolean' } },
  required: ['restarted'],
  additionalProperties: true,
}

// ---------------------------------------------------------------------------
// Expert / skill / connector hub (`chatToolbox/hubStatus`). One read-only
// answer per source: what the running DSH exposes, or why it exposes nothing.
// ---------------------------------------------------------------------------

let hubStatusSchemaValue

const hubStatusFields = () => ({
  experts: z.object({
    available: z.boolean(),
    count: z.number().int().min(0),
    defaultId: z.string().min(1).optional(),
    reason: z.enum(['presets-missing', 'presets-failed']).optional(),
  }),
  skills: z.object({
    registry: z.boolean(),
    sessionCatalog: z.boolean(),
  }),
  connectors: z.object({
    available: z.boolean(),
    writable: z.boolean(),
    count: z.number().int().min(0),
    reason: z.string().optional(),
  }),
})

const hubStatusSchema = () => (hubStatusSchemaValue ??= z.object(hubStatusFields()))

const hubStatusJsonSchema = {
  type: 'object',
  properties: {
    experts: {
      type: 'object',
      properties: {
        available: { type: 'boolean' },
        count: { type: 'integer', minimum: 0 },
        defaultId: { type: 'string', minLength: 1 },
        reason: { type: 'string', enum: ['presets-missing', 'presets-failed'] },
      },
      required: ['available', 'count'],
      additionalProperties: true,
    },
    skills: {
      type: 'object',
      properties: {
        registry: { type: 'boolean' },
        sessionCatalog: { type: 'boolean' },
      },
      required: ['registry', 'sessionCatalog'],
      additionalProperties: true,
    },
    connectors: {
      type: 'object',
      properties: {
        available: { type: 'boolean' },
        writable: { type: 'boolean' },
        count: { type: 'integer', minimum: 0 },
        reason: { type: 'string' },
      },
      required: ['available', 'writable', 'count'],
      additionalProperties: true,
    },
  },
  required: ['experts', 'skills', 'connectors'],
  additionalProperties: true,
}

// ---------------------------------------------------------------------------
// Expert tab (`chatToolbox/experts*`). Host presets are read-only; the plugin's
// own experts are stored beside the other runtime files and registered as real
// presets, so every answer carries the registration state.
// ---------------------------------------------------------------------------

const expertStatusFields = () => z.enum(['registered', 'broken', 'unregistered', 'pending'])

const expertViewFields = () => ({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  base: z.string().min(1),
  promptLength: z.number().int().min(0),
  presetId: z.string().min(1),
  status: expertStatusFields(),
  detail: z.string().optional(),
})

/** The save request stays permissive so invalid input reaches the Host's own
 *  validation and comes back as per-field errors. */
const expertInputFields = () => ({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  base: z.string(),
  prompt: z.string(),
})

let expertsOverviewSchemaValue
let expertsReadRequestSchemaValue
let strictExpertsReadRequestSchemaValue
let expertsReadResultSchemaValue
let expertsSaveRequestSchemaValue
let strictExpertsSaveRequestSchemaValue
let expertsSaveResultSchemaValue
let expertsRemoveRequestSchemaValue
let strictExpertsRemoveRequestSchemaValue
let expertsRemoveResultSchemaValue

const expertsOverviewSchema = () => (expertsOverviewSchemaValue ??= z.object({
  available: z.boolean(),
  reason: z.enum(['presets-missing', 'presets-failed']).optional(),
  detail: z.string().optional(),
  defaultId: z.string().min(1).optional(),
  presets: z.array(z.object({
    id: z.string().min(1),
    name: z.string().optional(),
    description: z.string().optional(),
    order: z.number().optional(),
    broken: z.string().optional(),
    isDefault: z.boolean(),
  })),
  experts: z.array(z.object(expertViewFields())),
}))

const expertsReadRequestFields = () => ({ id: z.string().min(1) })
const expertsReadRequestSchema = () => (expertsReadRequestSchemaValue ??= z.object(expertsReadRequestFields()))
const strictExpertsReadRequestSchema = () => (strictExpertsReadRequestSchemaValue ??= z.strictObject(expertsReadRequestFields()))

const expertsReadResultSchema = () => (expertsReadResultSchemaValue ??= z.object({
  kind: z.enum(['preset', 'expert']),
  id: z.string().min(1),
  name: z.string().optional(),
  description: z.string().optional(),
  content: z.string().optional(),
  broken: z.string().optional(),
  base: z.string().optional(),
  prompt: z.string().optional(),
  promptLength: z.number().int().min(0).optional(),
  presetId: z.string().optional(),
  status: expertStatusFields().optional(),
  detail: z.string().optional(),
}))

const expertsSaveRequestFields = () => ({ expert: z.object(expertInputFields()) })
const expertsSaveRequestSchema = () => (expertsSaveRequestSchemaValue ??= z.object(expertsSaveRequestFields()))
const strictExpertsSaveRequestSchema = () => (strictExpertsSaveRequestSchemaValue ??= z.strictObject(expertsSaveRequestFields()))
const expertsSaveResultSchema = () => (expertsSaveResultSchemaValue ??= z.object({ expert: z.object(expertViewFields()) }))

const expertsRemoveRequestFields = () => ({ id: z.string().min(1) })
const expertsRemoveRequestSchema = () => (expertsRemoveRequestSchemaValue ??= z.object(expertsRemoveRequestFields()))
const strictExpertsRemoveRequestSchema = () => (strictExpertsRemoveRequestSchemaValue ??= z.strictObject(expertsRemoveRequestFields()))
const expertsRemoveResultSchema = () => (expertsRemoveResultSchemaValue ??= z.object({ removed: z.literal(true) }))

const expertStatusJsonSchema = { type: 'string', enum: ['registered', 'broken', 'unregistered', 'pending'] }
const expertViewJsonSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', minLength: 1 },
    name: { type: 'string', minLength: 1 },
    description: { type: 'string' },
    base: { type: 'string', minLength: 1 },
    promptLength: { type: 'integer', minimum: 0 },
    presetId: { type: 'string', minLength: 1 },
    status: expertStatusJsonSchema,
    detail: { type: 'string' },
  },
  required: ['id', 'name', 'base', 'promptLength', 'presetId', 'status'],
  additionalProperties: true,
}
const expertInputJsonSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    description: { type: 'string' },
    base: { type: 'string' },
    prompt: { type: 'string' },
  },
  required: ['id', 'name', 'base', 'prompt'],
  additionalProperties: true,
}
const expertsOverviewJsonSchema = {
  type: 'object',
  properties: {
    available: { type: 'boolean' },
    reason: { type: 'string', enum: ['presets-missing', 'presets-failed'] },
    detail: { type: 'string' },
    defaultId: { type: 'string', minLength: 1 },
    presets: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', minLength: 1 },
          name: { type: 'string' },
          description: { type: 'string' },
          order: { type: 'number' },
          broken: { type: 'string' },
          isDefault: { type: 'boolean' },
        },
        required: ['id', 'isDefault'],
        additionalProperties: true,
      },
    },
    experts: { type: 'array', items: expertViewJsonSchema },
  },
  required: ['available', 'presets', 'experts'],
  additionalProperties: true,
}
const expertsReadRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { id: { type: 'string', minLength: 1 } },
  required: ['id'],
  additionalProperties,
})
const expertsReadResultJsonSchema = {
  type: 'object',
  properties: {
    kind: { type: 'string', enum: ['preset', 'expert'] },
    id: { type: 'string', minLength: 1 },
    name: { type: 'string' },
    description: { type: 'string' },
    content: { type: 'string' },
    broken: { type: 'string' },
    base: { type: 'string' },
    prompt: { type: 'string' },
    promptLength: { type: 'integer', minimum: 0 },
    presetId: { type: 'string' },
    status: expertStatusJsonSchema,
    detail: { type: 'string' },
  },
  required: ['kind', 'id'],
  additionalProperties: true,
}
const expertsSaveRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { expert: expertInputJsonSchema },
  required: ['expert'],
  additionalProperties,
})
const expertsSaveResultJsonSchema = {
  type: 'object',
  properties: { expert: expertViewJsonSchema },
  required: ['expert'],
  additionalProperties: true,
}
const expertsRemoveRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { id: { type: 'string', minLength: 1 } },
  required: ['id'],
  additionalProperties,
})
const expertsRemoveResultJsonSchema = {
  type: 'object',
  properties: { removed: { type: 'boolean' } },
  required: ['removed'],
  additionalProperties: true,
}

// ---------------------------------------------------------------------------
// Skill tab (`chatToolbox/skills*`). Discovery stays with DSH; writes are
// confined to the user skill root and deletions to plugin-created skills.
// ---------------------------------------------------------------------------

const skillScopeFields = () => ({
  sessionId: z.string().min(1).optional(),
  cwd: z.string().min(1).optional(),
})
const skillViewFields = () => ({
  name: z.string().min(1),
  description: z.string(),
  whenToUse: z.string().optional(),
  path: z.string().optional(),
  modelInvocable: z.boolean().optional(),
  managed: z.boolean(),
  pendingDiscovery: z.boolean().optional(),
})

let skillsOverviewRequestSchemaValue
let strictSkillsOverviewRequestSchemaValue
let skillsOverviewResultSchemaValue
let skillsReadRequestSchemaValue
let strictSkillsReadRequestSchemaValue
let skillsReadResultSchemaValue
let skillsSaveRequestSchemaValue
let strictSkillsSaveRequestSchemaValue
let skillsSaveResultSchemaValue
let skillsRemoveRequestSchemaValue
let strictSkillsRemoveRequestSchemaValue
let skillsRemoveResultSchemaValue

const skillsOverviewRequestFields = () => skillScopeFields()
const skillsOverviewRequestSchema = () => (skillsOverviewRequestSchemaValue ??= z.object(skillsOverviewRequestFields()))
const strictSkillsOverviewRequestSchema = () => (strictSkillsOverviewRequestSchemaValue ??= z.strictObject(skillsOverviewRequestFields()))
const skillsOverviewResultSchema = () => (skillsOverviewResultSchemaValue ??= z.object({
  root: z.string().min(1),
  source: z.enum(['session', 'registry', 'none']),
  sessionScoped: z.boolean(),
  warning: z.string().optional(),
  detail: z.string().optional(),
  manifestWarning: z.string().optional(),
  skills: z.array(z.object(skillViewFields())),
}))

const skillsReadRequestFields = () => ({ name: z.string().min(1), ...skillScopeFields() })
const skillsReadRequestSchema = () => (skillsReadRequestSchemaValue ??= z.object(skillsReadRequestFields()))
const strictSkillsReadRequestSchema = () => (strictSkillsReadRequestSchemaValue ??= z.strictObject(skillsReadRequestFields()))
const skillsReadResultSchema = () => (skillsReadResultSchemaValue ??= z.object({
  ...skillViewFields(),
  content: z.string().optional(),
  truncated: z.boolean().optional(),
}))

const skillsSaveRequestFields = () => ({
  skill: z.object({
    name: z.string(),
    description: z.string(),
    whenToUse: z.string().optional(),
    body: z.string(),
    userInvocable: z.boolean().optional(),
    modelInvocable: z.boolean().optional(),
  }),
})
const skillsSaveRequestSchema = () => (skillsSaveRequestSchemaValue ??= z.object(skillsSaveRequestFields()))
const strictSkillsSaveRequestSchema = () => (strictSkillsSaveRequestSchemaValue ??= z.strictObject(skillsSaveRequestFields()))
const skillsSaveResultSchema = () => (skillsSaveResultSchemaValue ??= z.object({
  name: z.string().min(1),
  path: z.string().min(1),
  managed: z.literal(true),
}))

const skillsRemoveRequestFields = () => ({ name: z.string().min(1) })
const skillsRemoveRequestSchema = () => (skillsRemoveRequestSchemaValue ??= z.object(skillsRemoveRequestFields()))
const strictSkillsRemoveRequestSchema = () => (strictSkillsRemoveRequestSchemaValue ??= z.strictObject(skillsRemoveRequestFields()))
const skillsRemoveResultSchema = () => (skillsRemoveResultSchemaValue ??= z.object({
  removed: z.literal(true),
  directoryRemoved: z.boolean(),
}))

const skillScopeJsonProperties = {
  sessionId: { type: 'string', minLength: 1 },
  cwd: { type: 'string', minLength: 1 },
}
const skillViewJsonSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1 },
    description: { type: 'string' },
    whenToUse: { type: 'string' },
    path: { type: 'string' },
    modelInvocable: { type: 'boolean' },
    managed: { type: 'boolean' },
    pendingDiscovery: { type: 'boolean' },
  },
  required: ['name', 'description', 'managed'],
  additionalProperties: true,
}
const skillsOverviewRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: skillScopeJsonProperties,
  additionalProperties,
})
const skillsOverviewResultJsonSchema = {
  type: 'object',
  properties: {
    root: { type: 'string', minLength: 1 },
    source: { type: 'string', enum: ['session', 'registry', 'none'] },
    sessionScoped: { type: 'boolean' },
    warning: { type: 'string' },
    detail: { type: 'string' },
    manifestWarning: { type: 'string' },
    skills: { type: 'array', items: skillViewJsonSchema },
  },
  required: ['root', 'source', 'sessionScoped', 'skills'],
  additionalProperties: true,
}
const skillsReadRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { name: { type: 'string', minLength: 1 }, ...skillScopeJsonProperties },
  required: ['name'],
  additionalProperties,
})
const skillsReadResultJsonSchema = {
  type: 'object',
  properties: {
    ...skillViewJsonSchema.properties,
    content: { type: 'string' },
    truncated: { type: 'boolean' },
  },
  required: ['name', 'description', 'managed'],
  additionalProperties: true,
}
const skillsSaveRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    skill: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        whenToUse: { type: 'string' },
        body: { type: 'string' },
        userInvocable: { type: 'boolean' },
        modelInvocable: { type: 'boolean' },
      },
      required: ['name', 'description', 'body'],
      additionalProperties: true,
    },
  },
  required: ['skill'],
  additionalProperties,
})
const skillsSaveResultJsonSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1 },
    path: { type: 'string', minLength: 1 },
    managed: { type: 'boolean' },
  },
  required: ['name', 'path', 'managed'],
  additionalProperties: true,
}
const skillsRemoveRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { name: { type: 'string', minLength: 1 } },
  required: ['name'],
  additionalProperties,
})
const skillsRemoveResultJsonSchema = {
  type: 'object',
  properties: {
    removed: { type: 'boolean' },
    directoryRemoved: { type: 'boolean' },
  },
  required: ['removed', 'directoryRemoved'],
  additionalProperties: true,
}

// ---------------------------------------------------------------------------
// Prompt enhancement (`promptEnhancer/*`), merged from `@local/prompt-enhancer`.
// The registry accepts one contribution per package + face, so both namespaces
// share this single Remote info; the namespace segment keeps them independent.
// ---------------------------------------------------------------------------

let enhancerRequestSchemaValue
let strictEnhancerRequestSchemaValue
let enhancerResultSchemaValue
let contextNotesSchemaValue
let emptyRequestSchemaValue
let strictEmptyRequestSchemaValue
let modelListResultSchemaValue
let previewRequestSchemaValue
let strictPreviewRequestSchemaValue

const referenceFields = () => ({
  marker: z.string().min(1),
  label: z.string(),
  clipboardText: z.string().min(1),
  appearance: z.enum(['session', 'file', 'folder']).optional(),
})

const commandFields = () => ({ name: z.string().min(1) })

/** One composer image the Host may attach to the rewrite request. */
const attachmentFields = () => ({
  type: z.enum(['image']),
  mediaType: z.string().min(1),
  data: z.string().min(1),
  name: z.string().optional(),
})

/** Text read from a non-image file chip in the current composer. */
const documentFields = () => ({
  name: z.string().max(DOCUMENT_LIMITS.maxNameChars * 2),
  text: z.string().min(1).max(DOCUMENT_LIMITS.wireChars),
  truncated: z.boolean().optional(),
})

const enhancerRequestFields = () => ({
  sessionId: z.string().min(1),
  prompt: z.string().min(1),
  command: z.object(commandFields()).optional(),
  references: z.array(z.object(referenceFields())).optional(),
  attachments: z.array(z.object(attachmentFields())).optional(),
  documents: z.array(z.object(documentFields())).max(DOCUMENT_LIMITS.maxDocuments).optional(),
  documentSkipped: z.number().int().min(0).max(DOCUMENT_LIMITS.maxReportedSkips).optional(),
})

const strictEnhancerRequestFields = () => ({
  sessionId: z.string().min(1),
  prompt: z.string().min(1),
  command: z.strictObject(commandFields()).optional(),
  references: z.array(z.strictObject(referenceFields())).optional(),
  attachments: z.array(z.strictObject(attachmentFields())).optional(),
  documents: z.array(z.strictObject(documentFields())).max(DOCUMENT_LIMITS.maxDocuments).optional(),
  documentSkipped: z.number().int().min(0).max(DOCUMENT_LIMITS.maxReportedSkips).optional(),
})

const enhancerRequestSchema = () => (enhancerRequestSchemaValue ??= z.object(enhancerRequestFields()))
const strictEnhancerRequestSchema = () => (strictEnhancerRequestSchemaValue ??= z.strictObject(strictEnhancerRequestFields()))

const previewRequestSchema = () => (previewRequestSchemaValue ??= z.object({ prompt: z.string().min(1) }))
const strictPreviewRequestSchema = () => (strictPreviewRequestSchemaValue ??= z.strictObject({ prompt: z.string().min(1) }))

/** What one assembly read, skipped, or cut short; omitted when context is off. */
const contextNotesSchema = () => (contextNotesSchemaValue ??= z.object({
  historyMessages: z.number(),
  failed: z.boolean().optional(),
  files: z.array(z.object({
    label: z.string(),
    chars: z.number(),
    truncated: z.boolean(),
    reason: z.string().optional(),
  })),
  images: z.object({ read: z.number(), skipped: z.number() }),
  documents: z.object({
    read: z.number(),
    skipped: z.number(),
    truncated: z.array(z.object({ name: z.string(), chars: z.number() })),
  }),
  expanded: z.object({
    retries: z.number(),
    maxTokens: z.number(),
  }).optional(),
}))

const enhancerResultSchema = () => (enhancerResultSchemaValue ??= z.object({
  text: z.string().min(1),
  notes: contextNotesSchema().optional(),
}))

const emptyRequestSchema = () => (emptyRequestSchemaValue ??= z.object({}))
const strictEmptyRequestSchema = () => (strictEmptyRequestSchemaValue ??= z.strictObject({}))

const reasoningEffortFields = () => ({ id: z.string().min(1), name: z.string().min(1) })
const routeFields = () => ({
  provider: z.string().min(1),
  providerName: z.string().min(1),
  model: z.string().min(1),
  name: z.string().min(1),
  reasoningEfforts: z.array(z.object(reasoningEffortFields())),
})
const modelListResultSchema = () => (modelListResultSchemaValue ??= z.object({
  routes: z.array(z.object(routeFields())),
}))

const emptyRequestJsonSchema = additionalProperties => ({
  type: 'object', properties: {}, additionalProperties,
})

const modelListResultJsonSchema = {
  type: 'object',
  properties: {
    routes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          provider: { type: 'string', minLength: 1 },
          providerName: { type: 'string', minLength: 1 },
          model: { type: 'string', minLength: 1 },
          name: { type: 'string', minLength: 1 },
          reasoningEfforts: {
            type: 'array',
            items: {
              type: 'object',
              properties: { id: { type: 'string', minLength: 1 }, name: { type: 'string', minLength: 1 } },
              required: ['id', 'name'],
              additionalProperties: true,
            },
          },
        },
        required: ['provider', 'providerName', 'model', 'name', 'reasoningEfforts'],
        additionalProperties: true,
      },
    },
  },
  required: ['routes'],
  additionalProperties: true,
}

const referenceJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    marker: { type: 'string', minLength: 1 },
    label: { type: 'string' },
    clipboardText: { type: 'string', minLength: 1 },
    appearance: { type: 'string', enum: ['session', 'file', 'folder'] },
  },
  required: ['marker', 'label', 'clipboardText'],
  additionalProperties,
})

const attachmentJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['image'] },
    mediaType: { type: 'string', minLength: 1 },
    data: { type: 'string', minLength: 1 },
    name: { type: 'string' },
  },
  required: ['type', 'mediaType', 'data'],
  additionalProperties,
})

const documentJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    name: { type: 'string', maxLength: DOCUMENT_LIMITS.maxNameChars * 2 },
    text: { type: 'string', minLength: 1, maxLength: DOCUMENT_LIMITS.wireChars },
    truncated: { type: 'boolean' },
  },
  required: ['name', 'text'],
  additionalProperties,
})

const enhancerRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: {
    sessionId: { type: 'string', minLength: 1 },
    prompt: { type: 'string', minLength: 1 },
    command: {
      type: 'object',
      properties: { name: { type: 'string', minLength: 1 } },
      required: ['name'],
      additionalProperties,
    },
    references: { type: 'array', items: referenceJsonSchema(additionalProperties) },
    attachments: { type: 'array', items: attachmentJsonSchema(additionalProperties) },
    documents: {
      type: 'array',
      maxItems: DOCUMENT_LIMITS.maxDocuments,
      items: documentJsonSchema(additionalProperties),
    },
    documentSkipped: {
      type: 'number',
      minimum: 0,
      maximum: DOCUMENT_LIMITS.maxReportedSkips,
    },
  },
  required: ['sessionId', 'prompt'],
  additionalProperties,
})

const contextNotesJsonSchema = {
  type: 'object',
  properties: {
    historyMessages: { type: 'number' },
    failed: { type: 'boolean' },
    files: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          chars: { type: 'number' },
          truncated: { type: 'boolean' },
          reason: { type: 'string' },
        },
        required: ['label', 'chars', 'truncated'],
        additionalProperties: true,
      },
    },
    images: {
      type: 'object',
      properties: { read: { type: 'number' }, skipped: { type: 'number' } },
      required: ['read', 'skipped'],
      additionalProperties: true,
    },
    documents: {
      type: 'object',
      properties: {
        read: { type: 'number' },
        skipped: { type: 'number' },
        truncated: {
          type: 'array',
          items: {
            type: 'object',
            properties: { name: { type: 'string' }, chars: { type: 'number' } },
            required: ['name', 'chars'],
            additionalProperties: true,
          },
        },
      },
      required: ['read', 'skipped', 'truncated'],
      additionalProperties: true,
    },
    expanded: {
      type: 'object',
      properties: {
        retries: { type: 'number' },
        maxTokens: { type: 'number' },
      },
      required: ['retries', 'maxTokens'],
      additionalProperties: true,
    },
  },
  required: ['historyMessages', 'files', 'images', 'documents'],
  additionalProperties: true,
}

const enhancerResultJsonSchema = {
  type: 'object',
  properties: {
    text: { type: 'string', minLength: 1 },
    notes: contextNotesJsonSchema,
  },
  required: ['text'],
  additionalProperties: true,
}

const previewRequestJsonSchema = additionalProperties => ({
  type: 'object',
  properties: { prompt: { type: 'string', minLength: 1 } },
  required: ['prompt'],
  additionalProperties,
})

/** Client-callable message recall, archive finalization, undo, UI options, and prompt-enhancement endpoints. */
export const TYPERT_REMOTE = createTypertRemoteInfo({
  package: PACKAGE,
  methods: {
    'chatToolbox/recall': {
      service: 'chatToolbox',
      description: 'Recall a pending inbox message in place or replace a session from before a sent user message.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'Target session identity and message selector (targetSeq, itemId, or latest).',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#RecallRequest`,
            create: recallRequestSchema,
            jsonSchema: recallRequestJsonSchema(true),
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#RecallRequest`,
            create: strictRecallRequestSchema,
            jsonSchema: recallRequestJsonSchema(false),
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#RecallResult`,
        create: recallResultSchema,
        description: 'Outcome of recalling the targeted message, including replacement session id and recalled text.',
        jsonSchema: recallResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 857, column: 3 },
    },
    'chatToolbox/finalizeArchive': {
      service: 'chatToolbox',
      description: 'Archive the original session after the client has switched to the recalled replacement session.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'Original session identity to archive.',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#ArchiveSessionRequest`,
            create: archiveRequestSchema,
            jsonSchema: archiveRequestJsonSchema(true),
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#ArchiveSessionRequest`,
            create: strictArchiveRequestSchema,
            jsonSchema: archiveRequestJsonSchema(false),
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ArchiveSessionResult`,
        create: archiveResultSchema,
        description: 'Archive confirmation.',
        jsonSchema: archiveResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1118, column: 3 },
    },
    'chatToolbox/undoRecall': {
      service: 'chatToolbox',
      description: 'Unarchive the original session and restore its pinned state when undoing a recall.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'Original and replacement session identities plus optional pin restoration.',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#UndoRecallRequest`,
            create: undoRequestSchema,
            jsonSchema: undoRequestJsonSchema(true),
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#UndoRecallRequest`,
            create: strictUndoRequestSchema,
            jsonSchema: undoRequestJsonSchema(false),
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#UndoRecallResult`,
        create: undoResultSchema,
        description: 'Restoration confirmation.',
        jsonSchema: undoResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1133, column: 3 },
    },
    'chatToolbox/archiveChild': {
      service: 'chatToolbox',
      description: 'Archive the temporary replacement session after the client has navigated back to the restored original session.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'Temporary replacement session identity to archive.',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#ArchiveSessionRequest`,
            create: archiveRequestSchema,
            jsonSchema: archiveRequestJsonSchema(true),
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#ArchiveSessionRequest`,
            create: strictArchiveRequestSchema,
            jsonSchema: archiveRequestJsonSchema(false),
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ArchiveSessionResult`,
        create: archiveResultSchema,
        description: 'Archive confirmation.',
        jsonSchema: archiveResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1177, column: 3 },
    },
    'chatToolbox/purgeResidues': {
      service: 'chatToolbox',
      description: 'Delete untracked file residues listed by a recall toast (created files the automatic rollback could not remove), confined to the session workspace.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Session whose workspace scopes the deletion, and the absolute paths to remove.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#PurgeResiduesRequest`,
          create: purgeResiduesRequestSchema,
          jsonSchema: purgeResiduesRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#PurgeResiduesRequest`,
          create: strictPurgeResiduesRequestSchema,
          jsonSchema: purgeResiduesRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#PurgeResiduesResult`,
        create: purgeResiduesResultSchema,
        description: 'Paths removed from disk and per-path failures.',
        jsonSchema: purgeResiduesResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 796, column: 3 },
    },
    'chatToolbox/uiOptions': {
      service: 'chatToolbox',
      description: 'Read the live UI feature toggles derived from the plugin configuration, including the conversation-area Chinese layer (chatZh, chatZhMode, chatZhTarget, chatZhTranslator, chatZhDict).',
      invocation: { kind: 'direct' },
      parameters: [],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#UiOptionsResult`,
        create: uiOptionsResultSchema,
        description: 'Feature toggles controlling optional client UI (sidebar activity bar, slash-menu Chinese descriptions) plus user description overrides, the conversation-area Chinese layer (chatZh, chatZhMode, chatZhTarget, chatZhTranslator) and its user dictionary (chatZhDict).',
        jsonSchema: uiOptionsResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1259, column: 3 },
    },
    'chatToolbox/changelog': {
      service: 'chatToolbox',
      description: 'Read the plugin package CHANGELOG text for the in-settings release-notes panel.',
      invocation: { kind: 'direct' },
      parameters: [],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ChangelogResult`,
        create: changelogResultSchema,
        description: 'Plain-text release notes capped at 20000 characters and whether the file was cut.',
        jsonSchema: changelogResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1274, column: 3 },
    },
    'chatToolbox/scanSlash': {
      service: 'chatToolbox',
      description: 'List every slash-menu row (commands + skills) for a session with its source description.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'Optional session whose command catalog and skill catalog to scan.',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#ScanSlashRequest`,
            create: scanSlashRequestSchema,
            jsonSchema: scanSlashRequestJsonSchema,
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#ScanSlashRequest`,
            create: strictScanSlashRequestSchema,
            jsonSchema: scanSlashRequestJsonSchema,
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ScanSlashResult`,
        create: scanSlashResultSchema,
        description: 'All slash-menu rows with source group, name, and source description.',
        jsonSchema: scanSlashResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1304, column: 3 },
    },
    'chatToolbox/translateSlash': {
      service: 'chatToolbox',
      description: 'Machine-translate untranslated slash descriptions to Simplified Chinese via the translator service.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'The untranslated rows to translate.',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#TranslateSlashRequest`,
            create: translateSlashRequestSchema,
            jsonSchema: translateSlashRequestJsonSchema,
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#TranslateSlashRequest`,
            create: strictTranslateSlashRequestSchema,
            jsonSchema: translateSlashRequestJsonSchema,
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#TranslateSlashResult`,
        create: translateSlashResultSchema,
        description: 'Chinese translations keyed by source group and name.',
        jsonSchema: translateSlashResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1359, column: 3 },
    },
    'chatToolbox/translateChat': {
      service: 'chatToolbox',
      description: 'Machine-translate conversation row fragments to Simplified Chinese via the translator service, one result per fragment.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'Conversation fragments to translate plus an optional target language tag.',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#TranslateChatRequest`,
            create: translateChatRequestSchema,
            jsonSchema: translateChatRequestJsonSchema,
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#TranslateChatRequest`,
            create: strictTranslateChatRequestSchema,
            jsonSchema: translateChatRequestJsonSchema,
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#TranslateChatResult`,
        create: translateChatResultSchema,
        description: 'Per-fragment Chinese translations (zh: null with an error code when one fragment failed) plus the skipped count.',
        jsonSchema: translateChatResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1407, column: 3 },
    },
    'chatToolbox/saveSlashOverrides': {
      service: 'chatToolbox',
      description: 'Merge description overrides into the user slash-zh.json dictionary and return the merged map.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'Dictionary entries (name or source:name to Chinese text) to merge and persist.',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#SaveSlashOverridesRequest`,
            create: saveSlashOverridesRequestSchema,
            jsonSchema: saveSlashOverridesRequestJsonSchema,
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#SaveSlashOverridesRequest`,
            create: strictSaveSlashOverridesRequestSchema,
            jsonSchema: saveSlashOverridesRequestJsonSchema,
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#SaveSlashOverridesResult`,
        create: saveSlashOverridesResultSchema,
        description: 'The merged override dictionary after persisting.',
        jsonSchema: saveSlashOverridesResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1460, column: 3 },
    },
    'chatToolbox/mcpOverview': {
      service: 'chatToolbox',
      description: 'Read the profile MCP manager row: configured servers with editable drafts and origins, plus plugin-registered and retained servers with runtime status.',
      invocation: { kind: 'direct' },
      parameters: [],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#McpOverview`,
        create: mcpOverviewSchema,
        description: 'Availability, writability, the owning row id and document path, and every managed, registered, or retained MCP server.',
        jsonSchema: mcpOverviewJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1485, column: 3 },
    },
    'chatToolbox/mcpStatuses': {
      service: 'chatToolbox',
      description: 'Read runtime MCP statuses only, so the settings page can poll without re-reading the profile document.',
      invocation: { kind: 'direct' },
      parameters: [],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#McpStatusesResult`,
        create: mcpStatusesResultSchema,
        description: 'One normalized runtime status per server the manager reports.',
        jsonSchema: mcpStatusesResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1500, column: 3 },
    },
    'chatToolbox/mcpSaveServer': {
      service: 'chatToolbox',
      description: 'Add, edit, rename, enable, or disable one configured MCP server in the manager row.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Server name, the name it replaces when renaming, and the transport-shaped draft.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#McpSaveRequest`,
          create: mcpSaveRequestSchema,
          jsonSchema: mcpSaveRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#McpSaveRequest`,
          create: strictMcpSaveRequestSchema,
          jsonSchema: mcpSaveRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#McpSaveResult`,
        create: mcpSaveResultSchema,
        description: 'The stored server name and the owning manager row id.',
        jsonSchema: mcpSaveResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1516, column: 3 },
    },
    'chatToolbox/mcpRemoveServer': {
      service: 'chatToolbox',
      description: 'Delete a user-added MCP server, or restore an inherited one to its base entry when restore is true.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Server to remove, and whether to restore the inherited entry instead of deleting it.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#McpRemoveRequest`,
          create: mcpRemoveRequestSchema,
          jsonSchema: mcpRemoveRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#McpRemoveRequest`,
          create: strictMcpRemoveRequestSchema,
          jsonSchema: mcpRemoveRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#McpRemoveResult`,
        create: mcpRemoveResultSchema,
        description: 'Removal confirmation.',
        jsonSchema: mcpRemoveResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1532, column: 3 },
    },
    'chatToolbox/mcpProbeServer': {
      service: 'chatToolbox',
      description: 'Probe one saved MCP server without touching its live instance: connect, list tools, close.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'The saved server to probe.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#McpProbeRequest`,
          create: mcpProbeRequestSchema,
          jsonSchema: mcpProbeRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#McpProbeRequest`,
          create: strictMcpProbeRequestSchema,
          jsonSchema: mcpProbeRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#McpProbeResultView`,
        create: mcpProbeResultSchema,
        description: 'Stage-classified probe outcome with tool names and independent cleanup result.',
        jsonSchema: mcpProbeResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1547, column: 3 },
    },
    'chatToolbox/mcpRestartServer': {
      service: 'chatToolbox',
      description: 'Rebuild one MCP server with a fresh reconnect budget.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'The server to restart.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#McpRestartRequest`,
          create: mcpRestartRequestSchema,
          jsonSchema: mcpRestartRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#McpRestartRequest`,
          create: strictMcpRestartRequestSchema,
          jsonSchema: mcpRestartRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#McpRestartResult`,
        create: mcpRestartResultSchema,
        description: 'Restart confirmation.',
        jsonSchema: mcpRestartResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1562, column: 3 },
    },
    'chatToolbox/hubStatus': {
      service: 'chatToolbox',
      description: 'Report which expert, skill, and connector sources the running DSH exposes, with counts where they are cheap to read.',
      invocation: { kind: 'direct' },
      parameters: [],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#HubStatus`,
        create: hubStatusSchema,
        description: 'Availability of the agent-preset registry, of the skill registry and the Session-addressed catalog, and of the MCP manager row.',
        jsonSchema: hubStatusJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1578, column: 3 },
    },
    'chatToolbox/expertsOverview': {
      service: 'chatToolbox',
      description: 'Read the expert tab: the Host presets and the plugin own experts, each with its registration state.',
      invocation: { kind: 'direct' },
      parameters: [],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ExpertsOverview`,
        create: expertsOverviewSchema,
        description: 'Availability of the preset registry, the Host presets it declares, and the plugin experts with their state.',
        jsonSchema: expertsOverviewJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1594, column: 3 },
    },
    'chatToolbox/expertsRead': {
      service: 'chatToolbox',
      description: 'Read one preset YAML composition, or one stored expert with its persona prompt.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Preset id or expert id.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#ExpertsReadRequest`,
          create: expertsReadRequestSchema,
          jsonSchema: expertsReadRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#ExpertsReadRequest`,
          create: strictExpertsReadRequestSchema,
          jsonSchema: expertsReadRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ExpertsReadResult`,
        create: expertsReadResultSchema,
        description: 'One preset composition or one stored expert, distinguished by kind.',
        jsonSchema: expertsReadResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1609, column: 3 },
    },
    'chatToolbox/expertsSave': {
      service: 'chatToolbox',
      description: 'Create or replace one expert, persist it, and register it as a preset.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'The expert to store; invalid input comes back as per-field errors.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#ExpertsSaveRequest`,
          create: expertsSaveRequestSchema,
          jsonSchema: expertsSaveRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#ExpertsSaveRequest`,
          create: strictExpertsSaveRequestSchema,
          jsonSchema: expertsSaveRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ExpertsSaveResult`,
        create: expertsSaveResultSchema,
        description: 'The stored expert with its registration state.',
        jsonSchema: expertsSaveResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1624, column: 3 },
    },
    'chatToolbox/expertsRemove': {
      service: 'chatToolbox',
      description: 'Delete one expert and withdraw its preset registration.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Expert id to delete.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#ExpertsRemoveRequest`,
          create: expertsRemoveRequestSchema,
          jsonSchema: expertsRemoveRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#ExpertsRemoveRequest`,
          create: strictExpertsRemoveRequestSchema,
          jsonSchema: expertsRemoveRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ExpertsRemoveResult`,
        create: expertsRemoveResultSchema,
        description: 'Removal confirmation.',
        jsonSchema: expertsRemoveResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1639, column: 3 },
    },
    'chatToolbox/skillsOverview': {
      service: 'chatToolbox',
      description: 'List the skills visible to one Session or the Host registry, with plugin ownership flags.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Optional Session id and working directory that select the skill view.',
        source: 'json',
        acceptsUndefined: true,
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#SkillsOverviewRequest`,
          create: skillsOverviewRequestSchema,
          jsonSchema: skillsOverviewRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#SkillsOverviewRequest`,
          create: strictSkillsOverviewRequestSchema,
          jsonSchema: skillsOverviewRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#SkillsOverview`,
        create: skillsOverviewResultSchema,
        description: 'The user skill root, discovery source, and visible skills.',
        jsonSchema: skillsOverviewResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1655, column: 3 },
    },
    'chatToolbox/skillsRead': {
      service: 'chatToolbox',
      description: 'Read one visible skill instruction file, capped for preview.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Skill name plus the optional Session scope used for discovery.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#SkillsReadRequest`,
          create: skillsReadRequestSchema,
          jsonSchema: skillsReadRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#SkillsReadRequest`,
          create: strictSkillsReadRequestSchema,
          jsonSchema: skillsReadRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#SkillsReadResult`,
        create: skillsReadResultSchema,
        description: 'Skill metadata and, for a local file, its bounded text content.',
        jsonSchema: skillsReadResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1673, column: 3 },
    },
    'chatToolbox/skillsSave': {
      service: 'chatToolbox',
      description: 'Add a skill under the user DSH skill root and record its ownership.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Skill name, description, optional when-to-use and invocation flags, and Markdown body.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#SkillsSaveRequest`,
          create: skillsSaveRequestSchema,
          jsonSchema: skillsSaveRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#SkillsSaveRequest`,
          create: strictSkillsSaveRequestSchema,
          jsonSchema: skillsSaveRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#SkillsSaveResult`,
        create: skillsSaveResultSchema,
        description: 'The written skill name and absolute SKILL.md path.',
        jsonSchema: skillsSaveResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1692, column: 3 },
    },
    'chatToolbox/skillsRemove': {
      service: 'chatToolbox',
      description: 'Delete one skill created by this plugin; unmanaged skills are refused.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Skill name to delete.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#SkillsRemoveRequest`,
          create: skillsRemoveRequestSchema,
          jsonSchema: skillsRemoveRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#SkillsRemoveRequest`,
          create: strictSkillsRemoveRequestSchema,
          jsonSchema: skillsRemoveRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#SkillsRemoveResult`,
        create: skillsRemoveResultSchema,
        description: 'Removal confirmation and whether the skill directory itself was removed.',
        jsonSchema: skillsRemoveResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 1707, column: 3 },
    },
    'promptEnhancer/enhance': {
      service: 'promptEnhancer',
      description: 'Rewrite composer arguments while protecting command and reference chips.',
      invocation: { kind: 'direct' },
      parameters: [
        {
          name: 'request',
          wire: 'request',
          description: 'Session identity, masked command arguments, readable reference marker metadata, and composer images for context.',
          source: 'json',
          codec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#EnhanceRequest`,
            create: enhancerRequestSchema,
            jsonSchema: enhancerRequestJsonSchema(true),
          },
          strictCodec: {
            mode: 'strict',
            typeSymbol: `${PACKAGE}#EnhanceRequest`,
            create: strictEnhancerRequestSchema,
            jsonSchema: enhancerRequestJsonSchema(false),
          },
        },
      ],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#EnhanceResult`,
        create: enhancerResultSchema,
        description: 'A complete, non-empty enhanced prompt with every supplied reference marker preserved, plus what context was read, skipped, or truncated.',
        jsonSchema: enhancerResultJsonSchema,
      },
      sourceLocation: { file: 'src/enhancer/service.js', line: 61, column: 3 },
    },
    'promptEnhancer/preview': {
      service: 'promptEnhancer',
      description: 'Preview the saved active profile against a sample prompt without touching any draft.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'A sample prompt to rewrite; no Session identity is involved.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#PreviewRequest`,
          create: previewRequestSchema,
          jsonSchema: previewRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#PreviewRequest`,
          create: strictPreviewRequestSchema,
          jsonSchema: previewRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#EnhanceResult`,
        create: enhancerResultSchema,
        description: 'A complete, non-empty rewrite of the sample prompt.',
        jsonSchema: enhancerResultJsonSchema,
      },
      sourceLocation: { file: 'src/enhancer/service.js', line: 65, column: 3 },
    },
    'promptEnhancer/listModels': {
      service: 'promptEnhancer',
      description: 'List available enhancement models and exact reasoning effort identifiers.',
      invocation: { kind: 'direct' },
      parameters: [{
        name: 'request',
        wire: 'request',
        description: 'Empty model-catalog request.',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#ModelListRequest`,
          create: emptyRequestSchema,
          jsonSchema: emptyRequestJsonSchema(true),
        },
        strictCodec: {
          mode: 'strict',
          typeSymbol: `${PACKAGE}#ModelListRequest`,
          create: strictEmptyRequestSchema,
          jsonSchema: emptyRequestJsonSchema(false),
        },
      }],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#ModelListResult`,
        create: modelListResultSchema,
        description: 'Available provider/model routes and their model-specific reasoning efforts.',
        jsonSchema: modelListResultJsonSchema,
      },
      sourceLocation: { file: 'src/enhancer/service.js', line: 77, column: 3 },
    },
  },
}, z)

export default TYPERT_REMOTE

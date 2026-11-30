import { z } from 'zod'
import { createTypertRemoteInfo } from './src/vendor/typert-remote-info.js'

const PACKAGE = '@local/chat-toolbox'

let recallRequestSchemaValue
let strictRecallRequestSchemaValue
let recallResultSchemaValue
let archiveRequestSchemaValue
let strictArchiveRequestSchemaValue
let archiveResultSchemaValue
let undoRequestSchemaValue
let strictUndoRequestSchemaValue
let undoResultSchemaValue
let uiOptionsResultSchemaValue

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
  wasPinned: z.boolean().optional(),
  workspaceId: z.string().min(1).optional(),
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
}))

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
    wasPinned: { type: 'boolean' },
    workspaceId: { type: 'string', minLength: 1 },
  },
  required: ['mode', 'originalSessionId', 'strategy', 'recalledText', 'attachmentCount', 'hadToolCalls', 'removedMessageCount'],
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
  },
  required: ['sidebarActivityBar'],
  additionalProperties: true,
}

/** Client-callable message recall, archive finalization, undo, and UI options endpoints. */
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
      sourceLocation: { file: 'index.js', line: 100, column: 3 },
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
      sourceLocation: { file: 'index.js', line: 115, column: 3 },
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
      sourceLocation: { file: 'index.js', line: 125, column: 3 },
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
      sourceLocation: { file: 'index.js', line: 135, column: 3 },
    },
    'chatToolbox/uiOptions': {
      service: 'chatToolbox',
      description: 'Read the live UI feature toggles derived from the plugin configuration.',
      invocation: { kind: 'direct' },
      parameters: [],
      cancellation: { parameter: 'signal' },
      result: {
        mode: 'strict',
        typeSymbol: `${PACKAGE}#UiOptionsResult`,
        create: uiOptionsResultSchema,
        description: 'Feature toggles controlling optional client UI, such as the sidebar activity bar.',
        jsonSchema: uiOptionsResultJsonSchema,
      },
      sourceLocation: { file: 'index.js', line: 145, column: 3 },
    },
  },
}, z)

export default TYPERT_REMOTE

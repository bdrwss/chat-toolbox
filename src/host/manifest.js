import TYPERT_REMOTE from '../../remote.js'

export const PACKAGE = TYPERT_REMOTE.package

function typeName(codec) {
  return codec.typeSymbol.slice(PACKAGE.length + 1)
}

// Copy wire metadata at import time without resolving any lazy validators.
const schemas = Object.create(null)
function serviceMembers(service, summaries) {
  const members = []
  for (const [endpoint, method] of Object.entries(TYPERT_REMOTE.spec.methods)) {
    if (method.service !== service) continue
    const name = endpoint.slice(service.length + 1)
    schemas[typeName(method.result)] = method.result.jsonSchema
    const parameters = method.parameters.map(parameter => {
      const type = typeName(parameter.codec)
      schemas[type] = parameter.codec.jsonSchema
      // The Host API has always spelled the empty model-catalog request inline.
      const request = type === 'ModelListRequest' ? '{}' : type
      return `${parameter.name}${parameter.acceptsUndefined ? '?' : ''}: ${request}`
    })
    parameters.push(`${method.cancellation.parameter}: AbortSignal`)
    members.push({
      kind: 'method',
      name,
      signature: `@Remote ${name}(${parameters.join(', ')}): Promise<${typeName(method.result)}>`,
      summary: summaries[name] ?? method.description,
    })
  }
  return () => members.map(member => ({ ...member }))
}

// Keep the Host's shorter summaries only where they differ from the wire docs.
const toolboxMembers = serviceMembers('chatToolbox', {
  recall: 'Recall a pending inbox message in place or build a truncated replacement session.',
  finalizeArchive: 'Archive the original session after the client switches to the replacement session.',
  archiveChild: 'Archive the temporary replacement session after navigating back to the restored original.',
  purgeResidues: 'Delete untracked file residues listed by a recall toast, confined to the session workspace.',
  uiOptions: 'Read the live UI feature toggles derived from the plugin configuration.',
  changelog: 'Read the shipped release notes for the settings panel.',
  translateChat: 'Machine-translate conversation row fragments to Chinese, one result per fragment so a failure cannot drop the batch.',
  mcpOverview: 'Read the profile MCP manager row: configured servers with drafts and origins, plus registered and retained servers.',
  mcpStatuses: 'Read runtime MCP statuses only, so the settings page can poll without re-reading the profile.',
  mcpSaveServer: 'Add, edit, rename, enable, or disable one configured MCP server.',
  mcpRemoveServer: 'Delete a user-added MCP server or restore an inherited one to its base entry.',
  mcpProbeServer: 'Probe one saved MCP server without touching its live instance.',
  expertsOverview: 'Read the Host presets and the plugin own experts, each with its registration state.',
})
const enhancerMembers = serviceMembers('promptEnhancer', {
  enhance: 'Rewrite a draft with the referenced file text, recent conversation, and composer images in view, without adding a Session message.',
  preview: 'Rewrite a sample prompt with the saved profile; nothing is written back.',
  listModels: 'List selectable enhancement routes and their exact reasoning efforts.',
})

// Nested wire schemas that the Host exposes as named types. References are
// keyed by identity so unrelated objects with similar fields stay independent.
const server = schemas.McpOverview.properties.servers.items
const draft = server.properties.draft
const named = {
  SlashRow: schemas.ScanSlashResult.properties.rows.items,
  SlashTranslation: schemas.TranslateSlashResult.properties.translations.items,
  ChatTranslation: schemas.TranslateChatResult.properties.translations.items,
  McpConfigValue: draft.properties.command,
  McpReconnect: draft.properties.reconnect,
  McpDraft: draft,
  McpStatusView: server.properties.status,
  McpServerView: server,
  McpStatusEntry: schemas.McpStatusesResult.properties.servers.items,
  ExpertView: schemas.ExpertsOverview.properties.experts.items,
  SkillView: schemas.SkillsOverview.properties.skills.items,
  ContextNotes: schemas.EnhanceResult.properties.notes,
}
const refs = new Map(Object.entries(named).map(([name, schema]) => [schema, name]))

// The Host guarantees these flags and UI options even though the wire also
// accepts old peers. Preserve the public aliases and declaration order.
const overrides = {
  McpConfigValue: 'string | { js: string }',
  McpRemoveResult: '{ removed: true }',
  McpRestartResult: '{ restarted: true }',
  ExpertsRemoveResult: '{ removed: true }',
  SkillsReadResult: 'SkillView & { content?: string; truncated?: boolean }',
  SkillsSaveResult: '{ name: string; path: string; managed: true }',
  SkillsRemoveResult: '{ removed: true; directoryRemoved: boolean }',
}
function declaration(schema) {
  const render = field => refs.get(field) ?? declaration(field)
  if (schema.properties) {
    const fields = Object.entries(schema.properties).map(([key, field]) => {
      const required = schema === schemas.UiOptionsResult || schema.required?.includes(key)
      return `${key}${required ? '' : '?'}: ${render(field)}`
    })
    return `{ ${fields.join('; ')} }`
  }
  if (schema.items) {
    const item = render(schema.items)
    return item.startsWith('{') ? `Array<${item}>` : `${item}[]`
  }
  if (schema.additionalProperties) return `Record<string, ${render(schema.additionalProperties)}>`
  if (schema.enum) return schema.enum.map(value => JSON.stringify(value)).join(' | ')
  return [schema.type].flat().map(type => type === 'integer' ? 'number' : type).join(' | ')
}
function serviceTypes(order) {
  const types = order.trim().split(/\s+/).map(name => ({
    name, declaration: overrides[name] ?? declaration(named[name] ?? schemas[name]),
  }))
  return () => types.map(type => ({ ...type }))
}

const toolboxTypes = serviceTypes(`
  RecallRequest RecallResult ArchiveSessionRequest ArchiveSessionResult UndoRecallRequest
  UndoRecallResult PurgeResiduesRequest PurgeResiduesResult UiOptionsResult ChangelogResult
  ScanSlashRequest SlashRow ScanSlashResult TranslateSlashRequest SlashTranslation
  TranslateSlashResult SaveSlashOverridesRequest SaveSlashOverridesResult TranslateChatRequest
  ChatTranslation TranslateChatResult McpConfigValue McpReconnect McpDraft McpStatusView
  McpServerView McpOverview McpStatusEntry McpStatusesResult McpSaveRequest McpSaveResult
  McpRemoveRequest McpRemoveResult McpProbeRequest McpProbeResultView McpRestartRequest
  McpRestartResult HubStatus ExpertView ExpertsOverview ExpertsReadRequest ExpertsReadResult
  ExpertsSaveRequest ExpertsSaveResult ExpertsRemoveRequest ExpertsRemoveResult SkillView
  SkillsOverviewRequest SkillsOverview SkillsReadRequest SkillsReadResult SkillsSaveRequest
  SkillsSaveResult SkillsRemoveRequest SkillsRemoveResult
`)
const enhancerTypes = serviceTypes(`
  EnhanceRequest PreviewRequest ContextNotes EnhanceResult ModelListResult
`)

/**
 * The merged strict Remote metadata.
 *
 * The Typert registry accepts exactly one contribution per package + face, so both
 * services are declared in one manifest and share the merged invocation list. Each
 * service keeps its own namespace (`chatToolbox`, `promptEnhancer`) on the wire.
 */
export function createHostManifest() {
  return {
    package: PACKAGE,
    face: 'host',
    schemas: [],
    model: {
      services: [{
        key: 'chatToolbox',
        exportName: 'default',
        tags: [],
        description: 'Chat toolbox host service: recall pending or sent user messages and expose the live UI feature toggles.',
        members: toolboxMembers(),
        types: toolboxTypes(),
      }, {
        key: 'promptEnhancer',
        exportName: 'enhancer',
        tags: [],
        description: 'Single-call composer prompt enhancement through the default Session route or an independent custom profile.',
        members: enhancerMembers(),
        types: enhancerTypes(),
      }],
      events: [],
      objects: [],
    },
    invocations: TYPERT_REMOTE.descriptors,
  }
}

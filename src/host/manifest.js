import TYPERT_REMOTE from '../../remote.js'

export const PACKAGE = TYPERT_REMOTE.package

function typeName(codec) {
  return codec.typeSymbol.slice(PACKAGE.length + 1)
}

// Snapshot the vendored RemoteInfo's definitions without resolving its lazy
// descriptors at import time. Each manifest gets its own mutable member objects.
function serviceMembers(service, summaries) {
  const members = []
  for (const [endpoint, method] of Object.entries(TYPERT_REMOTE.spec.methods)) {
    if (method.service !== service) continue
    const name = endpoint.slice(service.length + 1)
    const parameters = method.parameters.map(parameter => {
      const type = typeName(parameter.codec)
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
        types: [
          { name: 'RecallRequest', declaration: '{ sessionId: string; targetSeq?: number; itemId?: string; latest?: boolean }' },
          { name: 'RecallResult', declaration: '{ mode: "pending" | "replaced"; originalSessionId: string; newSessionId?: string; strategy: "pending" | "fresh-blank" | "fork"; boundarySeq?: number | null; recalledText: string; attachmentCount: number; recalledAttachments?: Array<{ type: "image" | "file"; mediaType?: string; data?: string; name?: string; error?: boolean }>; hadToolCalls: boolean; removedMessageCount: number; untracked?: { created: string[]; modified: string[]; deleted: string[] }; cleanedCount?: number; wasPinned?: boolean; workspaceId?: string }' },
          { name: 'ArchiveSessionRequest', declaration: '{ sessionId: string }' },
          { name: 'ArchiveSessionResult', declaration: '{ archived: boolean }' },
          { name: 'UndoRecallRequest', declaration: '{ originalSessionId: string; newSessionId: string; restorePinned?: boolean }' },
          { name: 'UndoRecallResult', declaration: '{ restored: boolean }' },
          { name: 'PurgeResiduesRequest', declaration: '{ sessionId: string; paths: string[] }' },
          { name: 'PurgeResiduesResult', declaration: '{ removed: string[]; failed: Array<{ path: string; message: string }> }' },
          { name: 'UiOptionsResult', declaration: '{ sidebarActivityBar: boolean; slashMenuZh: boolean; slashZhOverrides: Record<string, string>; chatZh: boolean; chatZhMode: "bilingual" | "zh"; chatZhTarget: string; chatZhTranslator: boolean; chatZhDict: Record<string, string> }' },
          { name: 'ChangelogResult', declaration: '{ text: string; truncated: boolean }' },
          { name: 'ScanSlashRequest', declaration: '{ sessionId?: string }' },
          { name: 'SlashRow', declaration: '{ source: "command" | "skill"; name: string; description: string }' },
          { name: 'ScanSlashResult', declaration: '{ rows: SlashRow[]; overrides: Record<string, string> }' },
          { name: 'TranslateSlashRequest', declaration: '{ items: SlashRow[] }' },
          { name: 'SlashTranslation', declaration: '{ source: "command" | "skill"; name: string; zh: string }' },
          { name: 'TranslateSlashResult', declaration: '{ translations: SlashTranslation[]; skipped: number }' },
          { name: 'SaveSlashOverridesRequest', declaration: '{ entries: Record<string, string> }' },
          { name: 'SaveSlashOverridesResult', declaration: '{ overrides: Record<string, string> }' },
          { name: 'TranslateChatRequest', declaration: '{ texts: string[]; target?: string }' },
          { name: 'ChatTranslation', declaration: '{ text: string; zh: string | null; error?: "timeout" | "unavailable" | "failed" }' },
          { name: 'TranslateChatResult', declaration: '{ translations: ChatTranslation[]; skipped: number }' },
          { name: 'McpConfigValue', declaration: 'string | { js: string }' },
          { name: 'McpReconnect', declaration: '{ enabled?: boolean; initialDelayMs?: number; maxDelayMs?: number; maxAttempts?: number }' },
          { name: 'McpDraft', declaration: '{ transport: "stdio" | "streamable-http"; command?: McpConfigValue; args?: McpConfigValue[]; env?: Record<string, McpConfigValue>; cwd?: McpConfigValue; url?: McpConfigValue; headers?: Record<string, McpConfigValue>; enabled?: boolean; startupTimeoutMs?: number; toolCallTimeoutMs?: number; closeTimeoutMs?: number; reconnect?: McpReconnect }' },
          { name: 'McpStatusView', declaration: '{ state: "connected" | "connecting" | "reconnecting" | "waiting-credentials" | "disabled" | "failed" | "closed" | "unknown"; toolCount?: number; attempt?: number; maxAttempts?: number; nextRetryAtMs?: number; lastError?: string; reason?: string; closeConfirmed?: boolean }' },
          { name: 'McpServerView', declaration: '{ name: string; source: "configured" | "registered" | "retained"; origin?: "user" | "inherited"; overridden?: boolean; toolNamespace: string; draft?: McpDraft; status: McpStatusView }' },
          { name: 'McpOverview', declaration: '{ available: boolean; writable: boolean; entryId?: string; documentPath?: string; unavailableReason?: "manager-missing" | "editor-missing" | "entry-missing"; detail?: string; servers: McpServerView[] }' },
          { name: 'McpStatusEntry', declaration: '{ name: string; configured: boolean; status: McpStatusView }' },
          { name: 'McpStatusesResult', declaration: '{ servers: McpStatusEntry[] }' },
          { name: 'McpSaveRequest', declaration: '{ name: string; originalName?: string; draft: McpDraft }' },
          { name: 'McpSaveResult', declaration: '{ name: string; entryId: string }' },
          { name: 'McpRemoveRequest', declaration: '{ name: string; restore?: boolean }' },
          { name: 'McpRemoveResult', declaration: '{ removed: true }' },
          { name: 'McpProbeRequest', declaration: '{ name: string }' },
          { name: 'McpProbeResultView', declaration: '{ ok: boolean; stage?: "connect" | "list"; message?: string; durationMs: number; serverInfo?: { name: string; version: string }; toolNames: string[]; truncated: boolean; closeConfirmed: boolean; cleanupError?: string }' },
          { name: 'McpRestartRequest', declaration: '{ name: string }' },
          { name: 'McpRestartResult', declaration: '{ restarted: true }' },
          { name: 'HubStatus', declaration: '{ experts: { available: boolean; count: number; defaultId?: string; reason?: "presets-missing" | "presets-failed" }; skills: { registry: boolean; sessionCatalog: boolean }; connectors: { available: boolean; writable: boolean; count: number; reason?: string } }' },
          { name: 'ExpertView', declaration: '{ id: string; name: string; description?: string; base: string; promptLength: number; presetId: string; status: "registered" | "broken" | "unregistered" | "pending"; detail?: string }' },
          { name: 'ExpertsOverview', declaration: '{ available: boolean; presetCount?: number; reason?: "presets-missing" | "presets-failed"; detail?: string; defaultId?: string; presets: Array<{ id: string; name?: string; description?: string; order?: number; broken?: string; isDefault: boolean }>; experts: ExpertView[] }' },
          { name: 'ExpertsReadRequest', declaration: '{ id: string; kind?: "preset" | "expert" }' },
          { name: 'ExpertsReadResult', declaration: '{ kind: "preset" | "expert"; id: string; name?: string; description?: string; content?: string; broken?: string; base?: string; prompt?: string; promptLength?: number; presetId?: string; status?: "registered" | "broken" | "unregistered" | "pending"; detail?: string }' },
          { name: 'ExpertsSaveRequest', declaration: '{ expert: { id: string; name: string; description?: string; base: string; prompt: string } }' },
          { name: 'ExpertsSaveResult', declaration: '{ expert: ExpertView }' },
          { name: 'ExpertsRemoveRequest', declaration: '{ id: string }' },
          { name: 'ExpertsRemoveResult', declaration: '{ removed: true }' },
          { name: 'SkillView', declaration: '{ name: string; description: string; whenToUse?: string; path?: string; modelInvocable?: boolean; managed: boolean; pendingDiscovery?: boolean }' },
          { name: 'SkillsOverviewRequest', declaration: '{ sessionId?: string; cwd?: string }' },
          { name: 'SkillsOverview', declaration: '{ root: string; source: "session" | "registry" | "none"; sessionScoped: boolean; warning?: string; detail?: string; manifestWarning?: string; skills: SkillView[] }' },
          { name: 'SkillsReadRequest', declaration: '{ name: string; sessionId?: string; cwd?: string }' },
          { name: 'SkillsReadResult', declaration: 'SkillView & { content?: string; truncated?: boolean }' },
          { name: 'SkillsSaveRequest', declaration: '{ skill: { name: string; description: string; whenToUse?: string; body: string; userInvocable?: boolean; modelInvocable?: boolean } }' },
          { name: 'SkillsSaveResult', declaration: '{ name: string; path: string; managed: true }' },
          { name: 'SkillsRemoveRequest', declaration: '{ name: string }' },
          { name: 'SkillsRemoveResult', declaration: '{ removed: true; directoryRemoved: boolean }' },
        ],
      }, {
        key: 'promptEnhancer',
        exportName: 'enhancer',
        tags: [],
        description: 'Single-call composer prompt enhancement through the default Session route or an independent custom profile.',
        members: enhancerMembers(),
        types: [
          { name: 'EnhanceRequest', declaration: '{ sessionId: string; prompt: string; command?: { name: string }; references?: Array<{ marker: string; label: string; clipboardText: string; appearance?: "session" | "file" | "folder" }>; attachments?: Array<{ type: "image"; mediaType: string; data: string; name?: string }> }' },
          { name: 'PreviewRequest', declaration: '{ prompt: string }' },
          { name: 'ContextNotes', declaration: '{ historyMessages: number; failed?: boolean; files: Array<{ label: string; chars: number; truncated: boolean; reason?: string }>; images: { read: number; skipped: number } }' },
          { name: 'EnhanceResult', declaration: '{ text: string; notes?: ContextNotes }' },
          { name: 'ModelListResult', declaration: '{ routes: Array<{ provider: string; providerName: string; model: string; name: string; reasoningEfforts: Array<{ id: string; name: string }> }> }' },
        ],
      }],
      events: [],
      objects: [],
    },
    invocations: TYPERT_REMOTE.descriptors,
  }
}

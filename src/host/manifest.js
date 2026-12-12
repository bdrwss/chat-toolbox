import TYPERT_REMOTE from '../../remote.js'

/** The merged bundle package. One package, one Host face, both Remote namespaces. */
export const PACKAGE = 'dsh-chat-toolbox'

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
        members: [{
          kind: 'method',
          name: 'recall',
          signature: '@Remote recall(request: RecallRequest, signal: AbortSignal): Promise<RecallResult>',
          summary: 'Recall a pending inbox message in place or build a truncated replacement session.',
        }, {
          kind: 'method',
          name: 'finalizeArchive',
          signature: '@Remote finalizeArchive(request: ArchiveSessionRequest, signal: AbortSignal): Promise<ArchiveSessionResult>',
          summary: 'Archive the original session after the client switches to the replacement session.',
        }, {
          kind: 'method',
          name: 'undoRecall',
          signature: '@Remote undoRecall(request: UndoRecallRequest, signal: AbortSignal): Promise<UndoRecallResult>',
          summary: 'Unarchive the original session and restore its pinned state when undoing a recall.',
        }, {
          kind: 'method',
          name: 'archiveChild',
          signature: '@Remote archiveChild(request: ArchiveSessionRequest, signal: AbortSignal): Promise<ArchiveSessionResult>',
          summary: 'Archive the temporary replacement session after navigating back to the restored original.',
        }, {
          kind: 'method',
          name: 'purgeResidues',
          signature: '@Remote purgeResidues(request: PurgeResiduesRequest, signal: AbortSignal): Promise<PurgeResiduesResult>',
          summary: 'Delete untracked file residues listed by a recall toast, confined to the session workspace.',
        }, {
          kind: 'method',
          name: 'uiOptions',
          signature: '@Remote uiOptions(signal: AbortSignal): Promise<UiOptionsResult>',
          summary: 'Read the live UI feature toggles derived from the plugin configuration.',
        }, {
          kind: 'method',
          name: 'changelog',
          signature: '@Remote changelog(signal: AbortSignal): Promise<ChangelogResult>',
          summary: 'Read the shipped release notes for the settings panel.',
        }, {
          kind: 'method',
          name: 'scanSlash',
          signature: '@Remote scanSlash(request: ScanSlashRequest, signal: AbortSignal): Promise<ScanSlashResult>',
          summary: 'List every slash-menu row (commands + skills) for a session with its source description.',
        }, {
          kind: 'method',
          name: 'translateSlash',
          signature: '@Remote translateSlash(request: TranslateSlashRequest, signal: AbortSignal): Promise<TranslateSlashResult>',
          summary: 'Machine-translate untranslated slash descriptions to Simplified Chinese via the translator service.',
        }, {
          kind: 'method',
          name: 'translateChat',
          signature: '@Remote translateChat(request: TranslateChatRequest, signal: AbortSignal): Promise<TranslateChatResult>',
          summary: 'Machine-translate conversation row fragments to Chinese, one result per fragment so a failure cannot drop the batch.',
        }, {
          kind: 'method',
          name: 'saveSlashOverrides',
          signature: '@Remote saveSlashOverrides(request: SaveSlashOverridesRequest, signal: AbortSignal): Promise<SaveSlashOverridesResult>',
          summary: 'Merge description overrides into the user slash-zh.json dictionary and return the merged map.',
        }, {
          kind: 'method',
          name: 'mcpOverview',
          signature: '@Remote mcpOverview(signal: AbortSignal): Promise<McpOverview>',
          summary: 'Read the profile MCP manager row: configured servers with drafts and origins, plus registered and retained servers.',
        }, {
          kind: 'method',
          name: 'mcpStatuses',
          signature: '@Remote mcpStatuses(signal: AbortSignal): Promise<McpStatusesResult>',
          summary: 'Read runtime MCP statuses only, so the settings page can poll without re-reading the profile.',
        }, {
          kind: 'method',
          name: 'mcpSaveServer',
          signature: '@Remote mcpSaveServer(request: McpSaveRequest, signal: AbortSignal): Promise<McpSaveResult>',
          summary: 'Add, edit, rename, enable, or disable one configured MCP server.',
        }, {
          kind: 'method',
          name: 'mcpRemoveServer',
          signature: '@Remote mcpRemoveServer(request: McpRemoveRequest, signal: AbortSignal): Promise<McpRemoveResult>',
          summary: 'Delete a user-added MCP server or restore an inherited one to its base entry.',
        }, {
          kind: 'method',
          name: 'mcpProbeServer',
          signature: '@Remote mcpProbeServer(request: McpProbeRequest, signal: AbortSignal): Promise<McpProbeResultView>',
          summary: 'Probe one saved MCP server without touching its live instance.',
        }, {
          kind: 'method',
          name: 'mcpRestartServer',
          signature: '@Remote mcpRestartServer(request: McpRestartRequest, signal: AbortSignal): Promise<McpRestartResult>',
          summary: 'Rebuild one MCP server with a fresh reconnect budget.',
        }, {
          kind: 'method',
          name: 'hubStatus',
          signature: '@Remote hubStatus(signal: AbortSignal): Promise<HubStatus>',
          summary: 'Report which expert, skill, and connector sources the running DSH exposes, with counts where they are cheap to read.',
        }, {
          kind: 'method',
          name: 'expertsOverview',
          signature: '@Remote expertsOverview(signal: AbortSignal): Promise<ExpertsOverview>',
          summary: 'Read the Host presets and the plugin own experts, each with its registration state.',
        }, {
          kind: 'method',
          name: 'expertsRead',
          signature: '@Remote expertsRead(request: ExpertsReadRequest, signal: AbortSignal): Promise<ExpertsReadResult>',
          summary: 'Read one preset YAML composition, or one stored expert with its persona prompt.',
        }, {
          kind: 'method',
          name: 'expertsSave',
          signature: '@Remote expertsSave(request: ExpertsSaveRequest, signal: AbortSignal): Promise<ExpertsSaveResult>',
          summary: 'Create or replace one expert, persist it, and register it as a preset.',
        }, {
          kind: 'method',
          name: 'expertsRemove',
          signature: '@Remote expertsRemove(request: ExpertsRemoveRequest, signal: AbortSignal): Promise<ExpertsRemoveResult>',
          summary: 'Delete one expert and withdraw its preset registration.',
        }, {
          kind: 'method',
          name: 'skillsOverview',
          signature: '@Remote skillsOverview(request?: SkillsOverviewRequest, signal: AbortSignal): Promise<SkillsOverview>',
          summary: 'List the skills visible to one Session or the Host registry, with plugin ownership flags.',
        }, {
          kind: 'method',
          name: 'skillsRead',
          signature: '@Remote skillsRead(request: SkillsReadRequest, signal: AbortSignal): Promise<SkillsReadResult>',
          summary: 'Read one visible skill instruction file, capped for preview.',
        }, {
          kind: 'method',
          name: 'skillsSave',
          signature: '@Remote skillsSave(request: SkillsSaveRequest, signal: AbortSignal): Promise<SkillsSaveResult>',
          summary: 'Add a skill under the user DSH skill root and record its ownership.',
        }, {
          kind: 'method',
          name: 'skillsRemove',
          signature: '@Remote skillsRemove(request: SkillsRemoveRequest, signal: AbortSignal): Promise<SkillsRemoveResult>',
          summary: 'Delete one skill created by this plugin; unmanaged skills are refused.',
        }],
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
          { name: 'ExpertsOverview', declaration: '{ available: boolean; reason?: "presets-missing" | "presets-failed"; detail?: string; defaultId?: string; presets: Array<{ id: string; name?: string; description?: string; order?: number; broken?: string; isDefault: boolean }>; experts: ExpertView[] }' },
          { name: 'ExpertsReadRequest', declaration: '{ id: string }' },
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
        members: [{
          kind: 'method',
          name: 'enhance',
          signature: '@Remote enhance(request: EnhanceRequest, signal: AbortSignal): Promise<EnhanceResult>',
          summary: 'Rewrite a draft with the referenced file text, recent conversation, and composer images in view, without adding a Session message.',
        }, {
          kind: 'method',
          name: 'preview',
          signature: '@Remote preview(request: PreviewRequest, signal: AbortSignal): Promise<EnhanceResult>',
          summary: 'Rewrite a sample prompt with the saved profile; nothing is written back.',
        }, {
          kind: 'method',
          name: 'listModels',
          signature: '@Remote listModels(request: {}, signal: AbortSignal): Promise<ModelListResult>',
          summary: 'List selectable enhancement routes and their exact reasoning efforts.',
        }],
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

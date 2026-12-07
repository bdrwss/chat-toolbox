import TYPERT_REMOTE from '../../remote.js'

/** The merged bundle package. One package, one Host face, both Remote namespaces. */
export const PACKAGE = '@local/chat-toolbox'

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
          name: 'uiOptions',
          signature: '@Remote uiOptions(signal: AbortSignal): Promise<UiOptionsResult>',
          summary: 'Read the live UI feature toggles derived from the plugin configuration.',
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
        }],
        types: [
          { name: 'RecallRequest', declaration: '{ sessionId: string; targetSeq?: number; itemId?: string; latest?: boolean }' },
          { name: 'RecallResult', declaration: '{ mode: "pending" | "replaced"; originalSessionId: string; newSessionId?: string; strategy: "pending" | "fresh-blank" | "fork"; boundarySeq?: number | null; recalledText: string; attachmentCount: number; recalledAttachments?: Array<{ type: "image" | "file"; mediaType?: string; data?: string; name?: string; error?: boolean }>; hadToolCalls: boolean; removedMessageCount: number; wasPinned?: boolean; workspaceId?: string }' },
          { name: 'ArchiveSessionRequest', declaration: '{ sessionId: string }' },
          { name: 'ArchiveSessionResult', declaration: '{ archived: boolean }' },
          { name: 'UndoRecallRequest', declaration: '{ originalSessionId: string; newSessionId: string; restorePinned?: boolean }' },
          { name: 'UndoRecallResult', declaration: '{ restored: boolean }' },
          { name: 'UiOptionsResult', declaration: '{ sidebarActivityBar: boolean; slashMenuZh: boolean; slashZhOverrides: Record<string, string>; chatZh: boolean; chatZhMode: "bilingual" | "zh"; chatZhTarget: string; chatZhTranslator: boolean; chatZhDict: Record<string, string> }' },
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
          summary: 'Rewrite a draft without adding a Session message.',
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
          { name: 'EnhanceRequest', declaration: '{ sessionId: string; prompt: string; command?: { name: string }; references?: Array<{ marker: string; label: string; clipboardText: string; appearance?: "session" | "file" | "folder" }> }' },
          { name: 'PreviewRequest', declaration: '{ prompt: string }' },
          { name: 'EnhanceResult', declaration: '{ text: string }' },
          { name: 'ModelListResult', declaration: '{ routes: Array<{ provider: string; providerName: string; model: string; name: string; reasoningEfforts: Array<{ id: string; name: string }> }> }' },
        ],
      }],
      events: [],
      objects: [],
    },
    invocations: TYPERT_REMOTE.descriptors,
  }
}

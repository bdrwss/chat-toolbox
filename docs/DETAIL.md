![Recall, history, draft review and connection status](preview.svg)

## Chat toolbox

Use Settings → General → Chat toolbox to toggle six tools independently. Switching one off retains its settings. Hover or focus an icon for help. Esc closes dialogs. The compatibility check distinguishes a closed surface from a missing anchor.

## Recall and version history

Recall from a message, the pending strip or the session header. Pending input is removed in place. Recalling sent input creates a replacement session ending just before it and archives the original. An existing draft is protected. The bottom notification offers Undo.

Open the timeline in the header. Use the arrow keys to compare branches, user message counts and excerpts from the last four user messages. Restoring a version reopens a permitted session without changing files or archiving your current session. The index holds up to 256 links and no message text.

Recall itself can restore snapshots and remove newly created files. Recovery of in-place changes outside file tools requires an available original. Workspace baseline contents live only in memory and are lost on restart. Back up important work first.

## Prompt enhancement

With a draft in the composer, use the sparkle button, the enhance shortcut or `/rewrite`. Compare the original with the rewrite, select individual changes or accept all. Unselected paragraphs keep their original text. Esc cancels. Applied edits can be undone. The tool checks the draft version and references before writing back and never sends a message automatically.

Settings → General → PromptCraft manages custom model and rule profiles, import, export and preview. The default follows the session model. Recent conversation, composer images and referenced files or sessions are included by default, with separate controls and size limits. Review the provider and reference scope before use.

## Activity bar and Chinese display

The 46 px activity bar supports workspace switching and remembers unpinned entries. It pauses under DS Bot. Slash-menu descriptions retain the original command names. The header cycles through bilingual, Chinese only and off. Translation targets row headings and previews, excluding expanded output and file contents. Dictionary-only mode skips machine translation. Host translation may forward text to its provider. Put `chat-zh.json` and `slash-zh.json` in `DSH_HOME/chat-toolbox/`. DSH_HOME defaults to `~/.dsh`.

## Experts, skills and MCP

Open the sidebar panel to start sessions with expert presets or create user skills. Only skills created by this plugin and still owned by it can be removed here.

The connectors tab reads status every three seconds. A manual test measures response time on a saved server. Errors are redacted. Invocation counts appear only when reported by the Host. Editing is limited to the manager's `servers` map and requires the configuration editor. Confirm the first local copy of inherited settings and any deletion. Literal environment and header values may be stored in plain text. Prefer Host credential references.

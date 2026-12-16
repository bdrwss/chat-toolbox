![Recall, history and draft review](preview.svg)

## Chat toolbox

Use Settings → General → Chat toolbox to toggle five tools independently. Switching one off retains its settings. Hover or focus an icon for help. Esc closes dialogs. The compatibility check distinguishes a closed surface from a missing anchor.

## Astra long-running tasks

Select **GPT-6.3 Astra → Persistent** in the conversation model menu. Start a task, then expand the timer below the composer for elapsed time, remaining budget, the local deadline and refresh count. After each 12-hour interval, the next model request sets the deadline to 24 hours after that request.

Use `/goal` with an objective and stop condition to continue across turns. After reopening a session, check the Goal bar and select **Resume goal** if needed. Changing the effort removes the timer and clock tools. To stop automatic rounds, select **Pause goal** separately.

## Recall and version history

Recall from a message, the pending strip or the session header. Pending input is removed in place. Recalling sent input creates a replacement session ending just before it and archives the original. An existing draft is protected. The bottom notification offers Undo.

Open the timeline in the header. Use the arrow keys to compare branches, user message counts and excerpts from the last four user messages. Restoring a version reopens a permitted session without changing files or archiving your current session. The index holds up to 256 links and no message text.

Recall itself can restore snapshots and remove newly created files. Recovery of in-place changes outside file tools requires an available original. Workspace baseline contents live only in memory and are lost on restart. Back up important work first.

## Prompt enhancement

With a draft in the composer, use the sparkle button, the enhance shortcut or `/rewrite`. Compare the original with the rewrite, select individual changes or accept all. Unselected paragraphs keep their original text. Esc cancels. Applied edits can be undone. The tool checks the draft version and references before writing back and never sends a message automatically.

Settings → General → PromptCraft manages custom model and rule profiles, import, export and preview. The default follows the session model. Recent conversation, composer images and referenced files or sessions are included by default, with separate controls and size limits. Review the provider and reference scope before use.

## Activity bar and Chinese display

The 46 px activity bar supports workspace switching and remembers unpinned entries. It pauses under DS Bot. Slash-menu descriptions retain the original command names. The header cycles through bilingual, Chinese only and off. Translation targets row headings and previews, excluding expanded output and file contents. Dictionary-only mode skips machine translation. Host translation may forward text to its provider. Put `chat-zh.json` and `slash-zh.json` in `DSH_HOME/chat-toolbox/`. DSH_HOME defaults to `~/.dsh`.

## Experts and skills

On the Plugins page, select Experts to start a session with a preset or Skills to browse the catalog and create user skills. Only skills created by this plugin and still owned by it can be removed here.

## Import MCP servers from JSON

Choose **Import from JSON** in the official Plugins → Connectors toolbar. Paste your configuration to preview the servers together. The toolbox rejects entries with fields it cannot map to the official configuration. For local commands, review the command and arguments and confirm that they may run. The toolbox saves the entries through the official Connectors API.

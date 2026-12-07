![Illustration of message recall into the composer and the prompt-enhancement sparkle button](preview.svg)

## Message recall

Every user and steering message row carries a recall action; the pending-steering strip above the composer and the session-header button recall the latest one.

- **Pending messages** are removed in place — no new session, no navigation.
- **Sent messages** are replaced by a clean session whose history is cut before that message, keeping the sidebar position, pin state, and model selection. The original session is archived and can be restored with **Undo** in the bottom toast.
- **File changes** made by tools for that turn are restored from snapshots, and the recalled text is backfilled into the composer without overwriting an existing draft.

## Prompt enhancement

The sparkle button at the right of the composer rewrites the current draft.

- **Never sends** — the result only replaces the draft, and one click restores the original.
- **Chip-safe** — slash commands and structured reference chips are preserved verbatim; an output that loses one is repaired once and then rejected instead of applied.
- **Profiles** — the default profile follows the session model and is read-only; custom profiles pin their own provider, model, temperature, reasoning effort, and prompt.
- **Settings → General → PromptCraft** manages profiles, imports/exports them as JSON, and previews a sample prompt against the saved profile.

## Sidebar activity bar

Optional (on by default). Turns the expanded left sidebar into a VS Code-style 46px icon column that stays visible and usable when collapsed, including the panel right-click menu and pin persistence.

## Slash-menu Chinese descriptions

Optional (on by default). Shows skill and command descriptions in the `/` popup in Chinese while keeping names and proper nouns verbatim. Display-only: skill and command behavior is unchanged, and unlisted entries keep English.

## Conversation Chinese layer

Optional (on by default). Shows the English text of chat rows (reasoning previews, tool calls, shell commands, row errors, context producers) in Chinese, live.

- **Dictionary first** — fixed identifiers resolve locally with no request; user entries live in `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json`.
- **Machine translation for prose** — debounced batches of at most 20 fragments, cached per fragment; one failed fragment never drops the rest.
- **Bilingual by default** — one grey line under the row; `zh` mode replaces the row text and restores it on switch-back, disable, or unmount.

## Limitations

File edits or shell commands already executed outside the file tools are not rolled back. Disabling the plugin hides these affordances and restores the default sidebar layout without touching existing sessions. Prompt enhancement needs a configured model route; the conversation layer needs the Host translator service, and degrades to the dictionary without it.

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

**What it reads (on by default)**: the full text of `@`-referenced files, the recent readable turns of this conversation, and the composer's images are assembled into the rewrite, so you do not have to paste them into the draft first.

- **Files**: the full UTF-8 text of an `@`-referenced file; binary, missing, or over-cap files are skipped or cut to the head and reported per item in the success toast (`not found`, `binary file`, `too large`, `unreadable`, `outside the workspace`, `exceeded the file count limit`, `exceeded the context budget`).
- **Folders**: a shallow listing (name and size) only — never dressed up as file content.
- **Sessions**: the readable turns of the `@`-referenced conversation.
- **This conversation**: the newest human and assistant turns; tool calls, reasoning, and compaction checkpoints are skipped.
- **Images**: only images attached to the **current composer**; images sent earlier are never read.
- **Budget**: files claim it first, the conversation gets what remains, and the total is `min(contextMaxBytes, max(1 KB, windowTokens × 4 × 25%))` — 4 is the assumed characters per token used to turn the token window into a byte budget. A file that does not fit is cut at its head and named in the toast, never silently truncated.
- **Switch**: **Settings → PromptCraft → Read context**. Off returns the request to its pre-context shape — same payload, same model call, no image blocks. The Host owns the switch; the client only sends what it has.
- **Safety**: the context and the images are labelled as material for understanding the draft, never as instructions; the marker protocol still rejects a result that loses, reorders, or invents a reference.

## Sidebar activity bar

Optional (on by default). Turns the expanded left sidebar into a VS Code-style 46px icon column that stays visible and usable when collapsed, including the panel right-click menu and pin persistence.

## Slash-menu Chinese descriptions

Optional (on by default). Shows skill and command descriptions in the `/` popup in Chinese while keeping names and proper nouns verbatim. Display-only: skill and command behavior is unchanged, and unlisted entries keep English.

## Conversation Chinese layer

Optional (on by default). Shows the English text in the *title area* of chat rows — the title and the collapsed summary — in Chinese, live: reasoning previews, tool calls, shell commands, row errors, context producers, and the raw message of a turn failure or model retry.

- **Header only** — the expanded body of a row is never read or translated: not file contents, diffs, command output, tool input and output, or reasoning bodies. A reasoning row is skipped while the host hides its preview.
- **Dictionary first** — fixed identifiers resolve locally with no request; user entries live in `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json`, and the built-in entries cover the common single words a row can show on its own.
- **Data stays as written** — paths, URLs, file names, shell commands, wildcard patterns, JSON and code, error codes, and unlisted single identifiers are never machine-translated.
- **Machine translation for prose** — debounced batches of at most 20 fragments, cached per fragment; one failed fragment never drops the rest. It needs DSH's optional translation plugin (「思考过程机器翻译」): without it prose stays as written and no request is sent. A failed fragment is retried after a growing wait and parked after six failures; a rejected batch pauses every request for a minute, and nothing is requested before the saved on/off state is known.
- **Bilingual by default** — one grey line under the row; `zh` mode replaces the row text and restores the host's latest text on switch-back, disable, or unmount.

## MCP servers

**Settings → MCP servers** manages the MCP servers of the current profile: connection state, enable/disable, connection test, restart, and each server's tool namespace (`mcp__name__tool`).

- **Scoped writes** — only the `servers` map of the profile's `@deepseek-ai/dsh-mcp-manager` row is read or written; other configuration keys and other plugin rows are untouched.
- **Read-only cases** — a server registered by a plugin is listed with its status but cannot be edited or deleted; an inherited server can be disabled or restored to its inherited entry, never deleted.
- **Saved entries only** — the connection test probes a saved entry, so a draft must be saved first; editing a running server rebuilds it, and its tools are briefly unavailable until it reconnects.
- **Secrets** — `env` and header values are stored in the profile in plain text; prefer `${credential:name}` templates. A value starting with `!!js ` is stored as a Loader expression.

## Limitations

Files created during a recalled message are removed even when created outside the file tools (shell commands, the design workbench, scripts), via a workspace baseline taken at turn start, and empty directories it created are pruned; in-place edits made outside the file tools are not rolled back because no original bytes were captured. The recall toast reports the cleanup, lists the changes it could not roll back, and offers a one-click cleanup for any created files left behind. Small text files edited or deleted in place are restored byte-for-byte from a memory-only, size-bounded content pre-image captured at turn start; baseline manifests persist across restarts so created-file cleanup survives a reload, while the content pre-images do not. Disabling the plugin hides these affordances and restores the default sidebar layout without touching existing sessions. Prompt enhancement needs a configured model route; the conversation layer's machine translation needs the Host translator service, and without it only the dictionary applies — free English text stays as written. MCP server management needs an active `mcp-manager` row and DSH's configuration editor; without them the page stays visible but read-only.

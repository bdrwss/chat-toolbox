# Third-party notices

## dsh-mo-anything

`src/anything` adapts the MIT-licensed [dsh-mo-anything 0.5.1](https://github.com/CM-Silence/dsh-mo-anything/tree/eba09f1eec310b778d658a2bac2d80e500201f08) npm distribution. See `src/anything/LICENSE` and `src/anything/THIRD-PARTY-NOTICES.md`. Only the local audio/video reader tools and bundled reader skills remain; all media generation code and model settings were removed, along with the separate updater. Proactive reading is off by default.

## Chat toolbox

This local distribution is adapted from `dsh-chat-toolbox` 4.1.0. Its supplied package manifest declares MIT. The supplied reference tree did not include a separate license file. Retain any existing attribution in the sources. No new upstream copyright holder is asserted here. Confirm the original notice before public redistribution.

## OpenAI Codex model instructions

OpenAI Codex, Copyright 2025 OpenAI. `src/vendor/astra-persistent.json` contains
only `persistent_instructions` and `persistent_turn_budget` for `gpt-6.3-astra`
from [the 0.177.4 catalog](https://github.com/openai/codex/blob/50c90d2e9294930c2a5ee77eb106498f1e2a096e/codex-rs/models-manager/models.json).
The source is licensed under the Apache License 2.0, included in
`src/vendor/codex-LICENSE.txt`. The toolbox adapts tool references to Harness at runtime.

## Typert Remote metadata

`src/vendor/typert-remote-info.js` is adapted from `@deepseek-ai/dsh-typert-protocol` 0.2.2-rc.5. Its distributed license follows.

MIT License

Copyright (c) 2026 DeepSeek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Prompt rewriting rules

Built-in legacy / intent-first / WorkBuddy prompt rules:
https://github.com/huaguoxingkong/dsh-prompt-rewriter
Copyright (c) 2026 dsh-prompt-rewriter contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

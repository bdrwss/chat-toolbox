import zh from './prompt.zh.json' with { type: 'json' }
import en from './prompt.en.json' with { type: 'json' }
import ja from './prompt.ja.json' with { type: 'json' }
import ko from './prompt.ko.json' with { type: 'json' }

const full = ({ composer, settings }) => ({ ...composer, ...settings })
export const promptDictionaries = {
  zh: full(zh), en: full(en), ja: full(ja), ko: full(ko),
  settingsZh: zh.settings, settingsEn: en.settings, settingsJa: ja.settings, settingsKo: ko.settings,
}

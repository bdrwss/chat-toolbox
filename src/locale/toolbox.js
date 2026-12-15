// Runtime UI copy is separate from the four plugin-manager metadata files.
import zh from './zh.json' with { type: 'json' }
import en from './en.json' with { type: 'json' }

export const { common: commonZh, recall: recallZh, hub: hubZh, chat: chatZhSettingsZh, slash: slashSettingsZh } = zh
export const { common: commonEn, recall: recallEn, hub: hubEn, chat: chatZhSettingsEn, slash: slashSettingsEn } = en
export const settingsZh = { ...zh.settings, ...zh.chat, ...zh.slash }
export const settingsEn = { ...en.settings, ...en.chat, ...en.slash }

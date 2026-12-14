import z from '@deepseek-ai/schemastery'
export const zhFields = {
  zhEnabled: z.boolean().default(true).volatile(),
  slashMenuZh: z.boolean().default(true).volatile(),
  chatZh: z.boolean().default(true).volatile(),
  chatZhMode: z.union(['bilingual', 'zh']).default('bilingual').volatile(),
  chatZhTarget: z.string().default('zh-CN').volatile(),
  translatorMode: z.union(['host', 'dictionary']).default('host').volatile(),
}

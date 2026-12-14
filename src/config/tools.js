import z from '@deepseek-ai/schemastery'
export const toolFields = {
  recallEnabled: z.boolean().default(true).volatile(),
  sidebarActivityBar: z.boolean().default(true).volatile(),
  panelPins: z.array(z.string()).default([]).volatile(),
  enhancerEnabled: z.boolean().default(true).volatile(),
  hubEnabled: z.boolean().default(true).volatile(),
  mcpEnabled: z.boolean().default(true).volatile(),
}

import { createHub } from './hub/page.js'
import { McpSectionIcon, McpSettingsPage } from './mcp/page.js'

export { HUB_PANEL_ID } from './hub/page.js'
export const { HubPage, registerHub } = createHub({ Page: McpSettingsPage, Icon: McpSectionIcon })

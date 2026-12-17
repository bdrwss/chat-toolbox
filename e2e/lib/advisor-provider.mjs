// Two synthetic model routes for the isolated DSH Web acceptance run. Requests
// never leave loopback. Retain counts and booleans only, never the request body.
import { once } from 'node:events'
import { createServer } from 'node:http'

export async function createAdvisorProvider() {
  const stats = { manual: 0, delivery: 0, answered: 0, assessed: 0, final: 0, unexpected: 0 }
  const server = createServer(async (req, res) => {
    try {
      if (req.method !== 'POST' || req.url !== '/v1/chat/completions') { res.writeHead(404).end(); return }
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const { model, messages, tools } = JSON.parse(Buffer.concat(chunks).toString())
      const input = JSON.stringify(messages)
      const hasTask = input.includes('Fixture task for delivery')
      let content = 'Fixture title'
      let call
      if (model === 'advisor-reader') {
        if (input.includes('Fixture private question')) stats.manual++
        else if (hasTask && input.includes('Fixture answer before review')) stats.delivery++
        else stats.unexpected++
        if (tools?.length) stats.unexpected++
        content = 'Fixture advice from the second model.'
      } else if (model === 'advisor-writer' && hasTask && tools?.some(tool => tool.function?.name === 'advisor_feedback')) {
        const id = /advisor_feedback using id ([a-f0-9-]+)/u.exec(input)?.[1]
        if (!id) {
          stats.answered++
          content = 'Fixture answer before review'
        } else if (input.includes('Assessment recorded.')) {
          stats.final++
          content = 'Fixture revised answer'
        } else if (input.includes('Fixture advice from the second model.')) {
          stats.assessed++
          call = { index: 0, id: 'call_review', type: 'function', function: { name: 'advisor_feedback',
            arguments: JSON.stringify({ id, decision: 'partial', reason: 'Fixture verification completed.' }) } }
        }
      }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
      const send = (delta, finish = null) => res.write('data: ' + JSON.stringify({ id: 'chatcmpl-fixture',
        object: 'chat.completion.chunk', model, created: Math.floor(Date.now() / 1000),
        choices: [{ index: 0, delta, finish_reason: finish }] }) + '\n\n')
      send({ role: 'assistant', ...(call ? { tool_calls: [call] } : { content }) })
      send({}, call ? 'tool_calls' : 'stop')
      res.end('data: [DONE]\n\n')
    } catch { stats.unexpected++; res.writeHead(400).end() }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const patch = [
    '', '- id: agent-default-model', '  config:', '    provider: advisor-local', '    model: advisor-writer',
    '- id: llm-pi-ai', '  config:', '    providers:', '      advisor-local:',
    '        displayName: Advisor Fixture', '        api: openai-completions',
    '        apiKeyEnv: TOOLBOX_FIXTURE_CREDENTIAL', `        baseURL: http://127.0.0.1:${server.address().port}/v1`,
    '        models:', '          - id: advisor-writer', '          - id: advisor-reader',
    '- id: chat-toolbox', '  config:', '    tools:', '      advisorRequiredEnabled: true', '      advisorMaxCalls: 1', '',
  ].join('\n')
  return { patch, stats, dispose() { server.close(); server.closeAllConnections() } }
}

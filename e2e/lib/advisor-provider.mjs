// Two synthetic model routes for the isolated DSH Web acceptance run. Requests
// never leave loopback. Retain counts and booleans only, never the request body.
import { once } from 'node:events'
import { createServer } from 'node:http'

export async function createAdvisorProvider() {
  const stats = { manual: 0, plan: 0, delivery: 0, answered: 0, assessed: 0, final: 0, unexpected: 0 }
  const server = createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && new URL(req.url, 'http://localhost').pathname === '/v1/models') {
        // Like Magpie, the ordinary chat directory omits every media model.
        const data = req.url === '/v1/models?kind=image,video,speech' ? [
          { id: 'fixture-draw', display_name: 'Fixture Image', kind: 'image' },
          { id: 'fixture-edit', display_name: 'Fixture Edit', kind: 'image' },
          { id: 'fixture-film', display_name: 'Fixture Video', kind: 'video' },
          { id: 'fixture-read', display_name: 'Fixture Audio', kind: 'speech' },
        ] : [{ id: 'advisor-writer' }, { id: 'advisor-reader' }]
        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ object: 'list', data }))
        return
      }
      if (req.method !== 'POST' || req.url !== '/v1/chat/completions') { res.writeHead(404).end(); return }
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const { model, messages, tools } = JSON.parse(Buffer.concat(chunks).toString())
      const input = JSON.stringify(messages)
      const hasTask = input.includes('Fixture task for delivery')
      let content = 'Fixture title'
      let call
      if (input.includes('fixtureDefect') && !tools?.length) {
        stats.reviewCalls = (stats.reviewCalls ?? 0) + 1
        if (input.includes('Independently check each claim')) {
          const id = input.match(/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}/i)?.[0]
          content = JSON.stringify([{ id, status: 'dismissed', reason: 'Fixture guarded' }])
        } else content = JSON.stringify({ text: 'Synthetic review', findings: [{ file: 'example.js', line: 1, title: 'Synthetic finding',
          severity: 'high', category: 'correctness', evidence: 'Fixture change', impact: 'Example', verification: 'Inspect' }] })
      } else if (model === 'advisor-reader') {
        if (input.includes('Fixture private question')) stats.manual++
        else if (hasTask && input.includes('Fixture answer before review')) stats.delivery++
        else if (input.includes('Fixture plan question')) stats.plan++
        else stats.unexpected++
        if (tools?.length) stats.unexpected++
        content = 'Fixture advice from the second model.\n\n'
          + Array.from({ length: 40 }, (_, index) => `Long scroll fixture ${index + 1}. ` + '验证摘要固定与正文滚动。').join('\n\n')
      } else if (model === 'advisor-writer' && hasTask && tools?.some(tool => tool.function?.name === 'advisor_feedback')) {
        const ids = [...input.matchAll(/advisor_feedback using id ([a-f0-9-]+)/gu)]
        const id = ids.at(-1)?.[1]
        if (input.includes('Fixture follow-up task')) {
          content = stats.delivery === 1 ? 'Follow-up draft' : 'Follow-up complete'
        } else if (!stats.plan && tools.some(tool => tool.function?.name === 'consult_advisor')) {
          call = { index: 0, id: 'call_plan', type: 'function', function: { name: 'consult_advisor',
            arguments: JSON.stringify({ reason: 'Fixture plan question' }) } }
        } else if (!stats.delivery) {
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
    '        displayName: Magpie Advisor Fixture', '        api: openai-completions',
    '        apiKeyEnv: TOOLBOX_FIXTURE_CREDENTIAL', `        baseURL: http://127.0.0.1:${server.address().port}/v1`,
    '        models:', '          - id: advisor-writer', '          - id: advisor-reader',
    '- id: chat-toolbox', '  config:', '    tools:', '      advisorRequiredEnabled: true', '      advisorMaxCalls: 2',
    '      codingResumeEnabled: true', '      codingContinuityPanelEnabled: true', '      codingDecisionEnabled: true',
    '      acceptanceEnabled: true', '      acceptancePanelEnabled: true', '      acceptanceEvidenceEnabled: true',
    '      reviewEnabled: true', '      reviewFindingsEnabled: true', '      reviewFeedbackEnabled: true', '',
  ].join('\n')
  return { patch, stats, dispose() { server.close(); server.closeAllConnections() } }
}

import { once } from 'node:events'
import { createServer } from 'node:http'

/** Loopback OpenAI-compatible model that deterministically calls media tools. */
export async function createMediaProvider() {
  const stats = { imageCalls: 0, videoCalls: 0, final: 0, requests: [] }
  // The fixture is deliberately stateless about message-history shape: each
  // new human turn first calls one tool, then answers after that tool result.
  const turnPhase = new Map()
  const server = createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/v1/models') {
      if (req.headers.authorization !== 'Bearer local-fixture-only') { res.writeHead(401).end(); return }
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ data: [
        { id: 'voice/tts-1', name: 'Remote Voice' }, { id: 'chat-only' },
      ] }))
      return
    }
    if (req.method === 'GET' && req.url === '/v1/models?kind=image,video,speech') {
      if (req.headers.authorization !== 'Bearer local-fixture-only') { res.writeHead(401).end(); return }
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ data: [
        { id: 'codex/gpt-image-2', display_name: 'GPT Image', kind: 'image' },
        { id: 'mcloud/Seedance-2.0', kind: 'video' },
      ] }))
      return
    }
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') { res.writeHead(404).end(); return }
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    let body
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { res.writeHead(400).end(); return }
    const messages = body.messages ?? []
    stats.requests.push({
      models: body.model,
      tools: (body.tools ?? []).map(tool => tool.function?.name).filter(Boolean),
      roles: messages.map(message => message.role),
      toolCallNames: messages.flatMap(message => message.tool_calls ?? []).map(call => call.function?.name),
    })
    const textOf = message => typeof message.content === 'string'
      ? message.content
      : Array.isArray(message.content)
        ? message.content.filter(block => block?.type === 'text').map(block => block.text).join('\n')
        : ''
    const humanTexts = messages.filter(message => message.role === 'user')
      .map(textOf)
      .filter(Boolean)
    const lastUser = [...humanTexts].reverse().find(text => !text.includes('<system-reminder>') && !text.includes('<available_skills>')) ?? ''
    const phaseKey = lastUser.slice(0, 200)
    const phase = turnPhase.get(body.model) ?? { phaseKey, tool: false }
    if (phaseKey !== phase.phaseKey) turnPhase.set(body.model, { phaseKey, tool: false })
    const current = phaseKey !== phase.phaseKey ? { phaseKey, tool: false } : phase
    const shouldCallTool = !current.tool
    current.tool = true
    turnPhase.set(body.model, current)
    let call
    let content = 'Done.'
    if (shouldCallTool) {
      if (/视频|video/iu.test(lastUser) && !/上一张|previous image/iu.test(lastUser)) {
        stats.videoCalls++
        call = { index: 0, id: 'call_video_fixture', type: 'function', function: {
          name: 'media_generate_video', arguments: JSON.stringify({ prompt: 'loopback video fixture', wait: true, duration: 1 }),
        } }
      } else {
        stats.imageCalls++
        const previous = /上一张|继续改|previous/iu.test(lastUser)
        call = { index: 0, id: 'call_image_fixture', type: 'function', function: {
          name: 'media_generate_image', arguments: JSON.stringify({ prompt: 'loopback image fixture', wait: true, ...(previous ? { use_previous: true } : {}) }),
        } }
      }
    } else {
      stats.final++
      const lastToolContent = messages.filter(message => message.role === 'tool').at(-1)?.content
      content = /succeeded/.test(String(lastToolContent))
        ? 'Media fixture completed.'
        : 'Media fixture reported a failure.'
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
    const send = (delta, finish = null) => res.write('data: ' + JSON.stringify({
      id: 'chatcmpl-media-fixture', object: 'chat.completion.chunk', model: body.model, created: 1,
      choices: [{ index: 0, delta, finish_reason: finish }],
    }) + '\n\n')
    send({ role: 'assistant', ...(call ? { tool_calls: [call] } : { content }) })
    send({}, call ? 'tool_calls' : 'stop')
    res.end('data: [DONE]\n\n')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  const patch = [
    '- id: agent-default-model', '  config:', '    provider: media-local', '    model: media-writer',
    '- id: llm-pi-ai', '  config:', '    providers:', '      media-local:',
    '        displayName: Magpie Media Fixture', '        api: openai-completions',
    '        apiKeyEnv: MEDIA_FIXTURE_CREDENTIAL', `        baseURL: http://127.0.0.1:${port}/v1`,
    '        models:', '          - id: media-writer', '            input: [text, image]',
    '      voice-local:', '        displayName: Voice Media Fixture', '        api: openai-completions',
    '        apiKeyEnv: MEDIA_FIXTURE_CREDENTIAL', `        baseURL: http://127.0.0.1:${port}/v1`,
    '        models:', '          - id: chat-only',
    '- id: chat-toolbox', '  config:', '    tools:', '      imageEnabled: true', '      videoEnabled: true',
    "      imageProvider: 'fake'", "      videoProvider: 'fake'", "      mediaOutputDir: 'generated-media'",
    '      advisorEnabled: false', '',
  ].join('\n')
  return { patch, stats, dispose() { server.close(); server.closeAllConnections() } }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import remote, { TYPERT_REMOTE } from '../remote.js'
import { createHostManifest } from '../src/host/manifest.js'

// Check the actual Typert projections, including nested arrays and the wrapper
// around a request. Both field order and required order are part of the wire.
function assertFields(schema, json, path) {
  if (schema.type === 'optional' || schema.type === 'nonoptional') {
    return assertFields(schema.unwrap(), json, path)
  }
  if (schema.type === 'array') {
    assert.equal(json.type, 'array', path)
    return assertFields(schema.unwrap(), json.items, `${path}[]`)
  }
  if (schema.type !== 'object') {
    assert.equal(json.properties, undefined, path)
    return
  }
  const fields = Object.keys(schema.shape)
  const required = fields.filter(name => !schema.shape[name].isOptional())
  assert.equal(json.type, 'object', path)
  assert.deepEqual(Object.keys(json.properties), fields, path)
  assert.deepEqual(json.required ?? [], required, `${path} required`)
  for (const name of fields) {
    assertFields(schema.shape[name], json.properties[name], `${path}.${name}`)
  }
}

// Exercise every declared field, including optional ones and one array element.
function example(json) {
  if (json.enum) return json.enum[0]
  if (json.properties) {
    return Object.fromEntries(Object.entries(json.properties).map(([name, field]) => [name, example(field)]))
  }
  if (json.items) return [example(json.items)]
  const type = Array.isArray(json.type) ? json.type[0] : json.type
  if (type === 'object') return { key: example(json.additionalProperties) }
  if (type === 'string') return 'value'
  if (type === 'boolean') return true
  return json.minimum ?? 0
}

test('every Remote input and result has a cached validator matching the ordered JSON fields', () => {
  assert.equal(TYPERT_REMOTE, remote)
  for (const method of remote.descriptors) {
    for (const codec of [method.input(), method.input({ strict: true }), method.result]) {
      const schema = codec.create()
      const json = codec.jsonSchema
      assert.equal(schema, codec.create(), method.id)
      assertFields(schema, json, method.id)
      const value = example(json)
      assert.deepEqual(schema.parse(value), value, method.id)
    }
  }
})

test('the media layout preference is optional for older hosts and strictly boolean', () => {
  const { result } = remote.methods['chatToolbox/uiOptions']
  const schema = result.create()
  const value = example(result.jsonSchema)
  delete value.multimodalMenuInlineEnabled
  schema.parse(value)
  for (const multimodalMenuInlineEnabled of [true, false]) schema.parse({ ...value, multimodalMenuInlineEnabled })
  for (const multimodalMenuInlineEnabled of [1, null, 'false']) assert.throws(() => schema.parse({ ...value, multimodalMenuInlineEnabled }))
})

test('the optional automatic advisor budget accepts only one to five whole calls', () => {
  const { result } = remote.methods['chatToolbox/uiOptions']
  assert.deepEqual(result.jsonSchema.properties.advisorMaxCalls, { type: 'integer', minimum: 1, maximum: 5 })
  const schema = result.create()
  const value = example(result.jsonSchema)
  for (const advisorMaxCalls of [undefined, 1, 2, 5]) schema.parse({ ...value, advisorMaxCalls })
  for (const advisorMaxCalls of [0, 1.5, 6, '2']) assert.throws(() => schema.parse({ ...value, advisorMaxCalls }))
})

test('legacy video duration is optional and does not cap future models at 30 seconds', () => {
  const { result } = remote.methods['chatToolbox/uiOptions']
  const value = example(result.jsonSchema)
  for (const videoDuration of [undefined, 1, 10, 45, 120]) result.create().parse({ ...value, videoDuration })
  for (const videoDuration of [0, 1.5, -2, '10']) assert.throws(() => result.create().parse({ ...value, videoDuration }))
})

test('strict requests reject extra keys even for the four legacy open JSON projections', () => {
  const open = new Set(['scanSlash', 'translateSlash', 'translateChat', 'saveSlashOverrides'])
  for (const method of remote.descriptors) {
    const [parameter] = method.parameters
    if (!parameter) continue
    const { codec, strictCodec } = parameter
    const request = example(codec.jsonSchema)
    const extra = { ...request, extra: true }
    assert.deepEqual(codec.create().parse(extra), request, method.id)
    assert.throws(() => strictCodec.create().parse(extra), method.id)
    assert.equal(codec.jsonSchema.additionalProperties, true, method.id)
    assert.equal(strictCodec.jsonSchema.additionalProperties, open.has(method.method), method.id)
    assert.equal(strictCodec.jsonSchema === codec.jsonSchema, open.has(method.method), method.id)
    assert.equal(method.input().create().safeParse({}).success, method.method === 'skillsOverview', method.id)
  }
})

test('only strict enhancement requests close nested composer metadata', () => {
  const { codec, strictCodec } = remote.methods['promptEnhancer/enhance'].parameters[0]
  const request = example(codec.jsonSchema)
  for (const name of ['command', 'references', 'attachments', 'documents']) {
    const loose = codec.jsonSchema.properties[name]
    const strict = strictCodec.jsonSchema.properties[name]
    assert.equal((loose.items ?? loose).additionalProperties, true, name)
    assert.equal((strict.items ?? strict).additionalProperties, false, name)
    const extra = { ...(loose.items ? request[name][0] : request[name]), extra: true }
    const input = { ...request, [name]: loose.items ? [extra] : extra }
    assert.deepEqual(codec.create().parse(input), request, name)
    assert.throws(() => strictCodec.create().parse(input), name)
  }
  assert.equal(codec.jsonSchema.properties.documentSkipped.type, 'number')
  assert.throws(() => codec.create().parse({ ...request, documentSkipped: 0.5 }))
})

test('mutating published JSON cannot change lazy validators or unrelated schemas', async () => {
  const { default: isolated } = await import('../remote.js?isolation')
  const recall = isolated.methods['chatToolbox/recall']
  const properties = recall.result.jsonSchema.properties
  properties.mode.enum.push('other')
  properties.originalSessionId.minLength = 0
  assert.throws(() => recall.result.create().shape.mode.parse('other'))
  assert.throws(() => recall.result.create().shape.originalSessionId.parse(''))
  assert.equal(properties.newSessionId.minLength, 1)
  const archive = isolated.methods['chatToolbox/finalizeArchive']
  const child = isolated.methods['chatToolbox/archiveChild']
  assert.equal(archive.result.create(), child.result.create())
  assert.equal(archive.parameters[0].codec.create(), child.parameters[0].codec.create())
  archive.parameters[0].codec.jsonSchema.properties.sessionId.minLength = 0
  assert.equal(child.parameters[0].codec.jsonSchema.properties.sessionId.minLength, 1)
  assert.equal(archive.parameters[0].strictCodec.jsonSchema.properties.sessionId.minLength, 1)
})

test('Host types describe the document inputs and context notes accepted by the wire', () => {
  const types = createHostManifest().model.services[1].types
  const declaration = name => types.find(type => type.name === name).declaration
  assert.match(declaration('EnhanceRequest'), /documents\?: Array<\{ name: string; text: string; truncated\?: boolean \}>; documentSkipped\?: number/)
  assert.match(declaration('ContextNotes'), /documents: \{ read: number; skipped: number; truncated: Array<\{ name: string; chars: number \}> \}/)
  assert.match(declaration('ContextNotes'), /expanded\?: \{ retries: number; maxTokens: number \}/)
})

test('Host manifests preserve invocation order and return fresh mutable service metadata', () => {
  const first = createHostManifest()
  const second = createHostManifest()
  assert.equal(first.invocations, remote.descriptors)
  assert.equal(second.invocations, remote.descriptors)
  const members = first.model.services.flatMap(service => service.members.map(member => `${service.key}/${member.name}`))
  assert.deepEqual(members, Object.keys(remote.methods))
  const [toolbox, enhancer] = first.model.services
  assert.equal(toolbox.members.find(m => m.name === 'skillsOverview').signature,
    '@Remote skillsOverview(request?: SkillsOverviewRequest, signal: AbortSignal): Promise<SkillsOverview>')
  assert.equal(enhancer.members.find(m => m.name === 'listModels').signature,
    '@Remote listModels(request: {}, signal: AbortSignal): Promise<ModelListResult>')
  first.model.services[0].members[0].name = 'changed'
  first.model.services[0].types.length = 0
  assert.equal(second.model.services[0].members[0].name, 'recall')
  assert.equal(second.model.services[0].types[0].name, 'RecallRequest')
})

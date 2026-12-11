import test from 'node:test'
import assert from 'node:assert/strict'
import remote from '../remote.js'

// The hand-written Typert descriptors carry every wire field twice: once as a
// zod schema (create) and once as a JSON Schema (jsonSchema). Nothing links the
// two at build time, so adding a field to only one of them used to pass all
// tests and drift silently. This guard walks both trees and compares their
// field sets, which is the part that actually breaks clients when it diverges.

function unwrap(schema) {
  // Input codecs wrap the business field in an envelope: { wire: innerSchema }.
  if (typeof schema?.unwrap === 'function') return schema.unwrap()
  return schema
}

function shapeOf(zod) {
  try {
    const shape = zod?.shape
    if (shape && typeof shape === 'object') return shape
    const unwrapped = unwrap(zod)
    if (unwrapped && unwrapped !== zod) return shapeOf(unwrapped)
  } catch { /* not a zod object */ }
  return null
}

function assertFieldSets(zod, jsonSchema, label) {
  const shape = shapeOf(zod)
  if (shape === null || !jsonSchema || typeof jsonSchema !== 'object') return
  const zodKeys = Object.keys(shape).sort()
  const jsonKeys = Object.keys(jsonSchema.properties ?? {}).sort()
  assert.deepEqual(jsonKeys, zodKeys, `${label}: JSON Schema fields must match the zod schema fields`)
  const zodRequired = zodKeys.filter(k => !shape[k].isOptional?.())
  const jsonRequired = [...(jsonSchema.required ?? [])].sort()
  assert.deepEqual(jsonRequired, zodRequired.sort(), `${label}: required fields must match`)
}

test('every descriptor keeps its zod schema and JSON Schema field sets in sync', () => {
  for (const d of remote.descriptors) {
    for (const strict of [false, true]) {
      const codec = d.input({ strict })
      assertFieldSets(codec.create(), codec.jsonSchema, `${d.id} input strict=${strict}`)
    }
    assertFieldSets(d.result.create(), d.result.jsonSchema, `${d.id} result`)
  }
})

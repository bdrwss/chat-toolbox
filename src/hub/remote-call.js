/**
 * Call one plugin Remote method and unwrap its `{ ok, value }` envelope.
 *
 * A rejected answer becomes an Error carrying the Host's stable code and
 * details, so forms can show per-field validation errors. Methods without a
 * business parameter must be called with only the signal; passing `{}` there
 * is rejected by the Gateway before the Host sees it.
 *
 * @param {object} remote The plugin's `chatToolbox` Remote namespace.
 * @param {string} name Method name.
 * @param {object} [request] Wire request; omitted for parameterless methods.
 * @param {AbortSignal} [signal] Optional caller lifetime.
 * @returns {Promise<any>}
 */
export async function callHubRemote(remote, name, request, signal) {
  const method = remote?.[name]
  if (typeof method !== 'function') throw new Error(`missing remote method: ${name}`)
  const response = request === undefined
    ? await method.call(remote, signal)
    : await method.call(remote, request, signal)
  if (response !== null && typeof response === 'object' && response.ok === true) return response.value
  // Bare values are accepted for test doubles and older Gateway envelopes.
  if (response !== null && typeof response === 'object' && !('ok' in response)) return response
  const error = response !== null && typeof response === 'object' ? response.error : undefined
  const failure = new Error(String(error?.message ?? error?.code ?? 'remote call failed'))
  failure.code = String(error?.code ?? '')
  failure.details = error?.details ?? {}
  throw failure
}

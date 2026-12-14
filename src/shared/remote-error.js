import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'

export function failure(code, message, details = {}) {
  return new RemoteError(`chatToolbox/${code}`, message, details)
}

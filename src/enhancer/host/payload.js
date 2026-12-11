import { Remote } from '@deepseek-ai/dsh-typert-protocol'

/** Keep host-only reference identities out of the model payload. */
export function enhancementPayload(request) {
  return {
    prompt: request.prompt,
    ...(request.command === undefined ? {} : { command: { name: request.command.name } }),
    ...(request.references === undefined ? {} : {
      references: request.references.map(reference => ({
        marker: reference.marker,
        label: reference.label,
        clipboardText: reference.clipboardText,
        ...(reference.appearance === undefined ? {} : { appearance: reference.appearance }),
      })),
    }),
  }
}

/**
 * The draft-only subset of an assembled payload.
 *
 * A repair pass corrects the reference-marker protocol, which lives entirely in
 * the draft: resending the file text and the conversation would multiply the
 * cost of the retry without telling the model anything new.
 */
export function draftOnlyPayload(payload) {
  return {
    prompt: payload.prompt,
    ...(payload.command === undefined ? {} : { command: payload.command }),
    ...(payload.references === undefined ? {} : { references: payload.references }),
  }
}

/** Apply the standard decorator from plain JavaScript at service construction. */
export function markRemote(instance, name) {
  Remote(name)(instance[name], {
    private: false,
    static: false,
    name,
    addInitializer(initializer) { initializer.call(instance) },
  })
}

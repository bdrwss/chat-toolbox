/** Scope-independent view of the currently enabled media tools. */
export function createMediaToolRegistry(runtime) {
  return {
    get(name) {
      return runtime.toolEntries().find(tool => tool.name === name)
    },
    getAll() {
      return runtime.toolEntries()
    },
  }
}

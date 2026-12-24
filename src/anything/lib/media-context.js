export function installMediaContext(ctx, switches, proactiveRead) {
  ctx.inject(['systemPrompt'], target => target.systemPrompt.section({
    name: 'mo-anything:media-read', order: 2949,
    text: () => {
      const readers = ['mo_audio_read', 'mo_video_read'].filter(name => switches[name]())
      if (!readers.length) return ''
      return [
        proactiveRead()
          ? 'You may inspect relevant user uploads when their contents help complete the task.'
          : 'Inspect user uploads only when the user requests reading or analysis.',
        ...readers.map(name => `Use ${name} to inspect ${name.split('_')[1]} uploads.`),
        'If a reader reports missing components, use request_install:true to ask the user through DSH. Stop on refusal.',
      ].join(' ')
    },
  }))
}

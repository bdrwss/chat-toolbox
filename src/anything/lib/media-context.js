export function installMediaContext(ctx, switches, proactiveRead, visible = () => true) {
  ctx.inject(['systemPrompt'], target => target.systemPrompt.section({
    name: 'mo-anything:media-on-demand', order: 2949,
    text: () => {
      if (!visible()) return '';
      const readers = ['mo_audio_read', 'mo_video_read'].filter(name => switches[name]());
      if (!readers.length && !switches.mo_image_generate() && !switches.mo_media_settings()) return '';
      return [
        proactiveRead()
          ? 'You may inspect relevant user uploads when their contents help complete the task.'
          : 'Inspect user uploads only when the user requests reading or analysis.',
        ...readers.map(name => `Use ${name} to inspect ${name.split('_')[1]} uploads.`),
        ...(readers.length ? ['If a reader reports missing components, use request_install:true to ask the user through DSH. Stop on refusal.'] : [])
      ].join(' ');
    }
  }));
}

export function wanVideoOptionSpec(model, protocol = '') {
  const key = `${model?.id || ''} ${model?.name || ''}`
  if (/happyhorse\s*1\.1|happy-horse\s*1\.1/iu.test(key)) return {
    ratio: { type: 'string', choices: ['16:9', '9:16', '1:1'], default: '16:9', labelZh: '宽高比' },
    resolution: { type: 'string', choices: ['480P', '720P', '1080P'], default: '720P', labelZh: '分辨率' },
    duration: { type: 'number', choices: [5, 10], default: 5, labelZh: '时长' },
  }
  if (/seedance\s*2(?:\.0|-0)|即梦\s*2(?:\.0|-0)/iu.test(key)) return {
    ratio: { type: 'string', choices: ['16:9', '9:16', '1:1'], default: '16:9', labelZh: '宽高比' },
    resolution: { type: 'string', choices: ['480P', '720P', '1080P'], default: '720P', labelZh: '分辨率' },
    duration: { type: 'number', choices: [5, 10, 15], default: 5, labelZh: '时长' },
    audio: { type: 'boolean', default: true, labelZh: '包含声音' },
  }
  if (protocol !== 'dashscope-wan3' && !/(?:wan|万相)[\s_.-]*3(?:[\s_.-]*0)?[\s_.-]*video(?:[\s_.-]*prime)?/iu.test(key)) return undefined
  return {
    ratio: { type: 'string', choices: ['adaptive', '16:9', '9:16', '1:1', '4:3', '3:4', '21:9'], default: 'adaptive', labelZh: '宽高比' },
    resolution: { type: 'string', choices: ['720P', '480P', '1080P'], default: '720P', labelZh: '分辨率' },
    duration: { type: 'number', min: 2, max: 30, default: 5, integer: true, labelZh: '时长' },
    audio: { type: 'boolean', default: true, labelZh: '包含声音' },
  }
}

export function videoRequest(text) {
  // Keep shot timings and the previous clip's settings out of the requested output format.
  const digits = '零一二三四五六七八九'
  text = text.replace(/(?<![一二三四五六七八九十百])([一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九两])(?=\s*秒)/gu,
    (_, value) => {
      if (!value.includes('十')) return String(value === '两' ? 2 : digits.indexOf(value))
      const [tens, units] = value.split('十')
      return String((tens ? digits.indexOf(tens) : 1) * 10 + digits.indexOf(units))
    })
  const before = match => text.slice(Math.max(0, match.index - 48), match.index)
  const unwanted = /(?:上次|上回|原来|不要|不是|避免|别再|instead of|\bnot)\s*(?:再?用|默认的?|回退到|生成|只有|是)?\s*(?:\d+(?:\.\d+)?\s*(?:秒钟?|s)\s*[、，,和]?\s*)?$/iu
  const durations = [...text.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s*(?:秒钟?|[- ]?(?:seconds?|secs?|s)(?![a-z]))/giu)]
    .filter(m => !/(?:[第前后每至~～–—-]|\d\s*到)\s*$/u.test(before(m)) && !unwanted.test(before(m)))
  const total = durations.findLast(m => /(?:时长|全长|片长|共计|总长|改为|改成|生成(?:一段)?|duration)\s*(?:为|是|[:：=])?\s*$/iu.test(before(m)))
  const seconds = total ?? (durations.length === 1 ? durations[0] : undefined)
  const resolutions = [...text.matchAll(/(?<![\d.])(\d{3,4}\s*p|\d{1,2}(?:\.\d+)?\s*k)(?![a-z\d])/giu)]
    .filter(m => !unwanted.test(before(m)))
  const resolution = resolutions.findLast(m => /(?:分辨率|改为|改成|resolution)\s*(?:为|是|[:：=])?\s*$/iu.test(before(m))) ?? resolutions.at(-1)
  const result = {}
  if (seconds) result.duration = Number(seconds[1])
  else if (/最[长大]的?(?:生成)?(?:时长|片长|视频)|时长最长|maximum duration/i.test(text)) result.duration = 'max'
  if (resolution) result.resolution = resolution[1].replace(/\s/g, '').toUpperCase()
  else if (/最[高大]的?(?:分辨率|画质)|分辨率最高|highest resolution/i.test(text)) result.resolution = 'max'
  return result
}

export function resolutionHeight(value) {
  const dimensions = value.split(/[x:]/).map(Number)
  if (dimensions.length === 2) return Math.min(...dimensions)
  return parseFloat(value) * (/k$/i.test(value) ? 540 : 1)
}
